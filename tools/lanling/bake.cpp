// 在开发机离线烘焙透明精灵。战斗端只读 WebP 与帧坐标。
#include "sculpt.hpp"
#include "costume.hpp"
#include "crew.hpp"
#include "actions.hpp"
#include "motion.hpp"
#include <webp/encode.h>
#include <filesystem>
#include <thread>
#include <atomic>
#include <fstream>
#include <iostream>
using namespace std;

constexpr V sun = {-.51f, .753f, .416f};
const V halfLight = unit(sun + Z);
struct Pixel {
    float depth = -1e6;
    V n;
    Mat m;
};
struct Screen {
    int width;
    float scale;
    vector<Pixel> buffer;
    Screen(int size, float s) : width(size), scale(s), buffer(size * size) {}
    V project(V p) const { return {p.x * scale + width * .5f, width * .5f - p.y * scale, p.z}; }
    V unproject(int x, int y, float d) const {
        return {(x + .5f - width * .5f) / scale, (width * .5f - y - .5f) / scale, d};
    }
    // 重心插值法线和颜色。投影为正交，剑刃不随景深缩放。
    template <bool shade> void draw(const Model &model, Basis camera) {
        for (auto &tri : model.tris) {
            auto map = [&](V p) { return project(camera(p)); };
            V a = map(tri.a.p), b = map(tri.b.p), c = map(tri.c.p);
            int x0 = max(0, int(ceilf(min({a.x, b.x, c.x}) - .5f)));
            int x1 = min(width - 1, int(floorf(max({a.x, b.x, c.x}) - .5f)));
            int y0 = max(0, int(ceilf(min({a.y, b.y, c.y}) - .5f)));
            int y1 = min(width - 1, int(floorf(max({a.y, b.y, c.y}) - .5f)));
            if (x0 > x1 || y0 > y1)
                continue;
            b = b - a;
            c = c - a;
            float det = b.x * c.y - b.y * c.x;
            if (abs(det) < 1e-7)
                continue;
            float inv = 1 / det;
            for (int y = y0; y <= y1; y++)
                for (int x = x0; x <= x1; x++) {
                    float dx = x + .5f - a.x, dy = y + .5f - a.y;
                    float u = (dx * c.y - dy * c.x) * inv, v = (dy * b.x - dx * b.y) * inv, w = 1 - u - v;
                    if (min({u, v, w}) < -.00001f)
                        continue;
                    float d = a.z + u * b.z + v * c.z;
                    Pixel &px = buffer[y * width + x];
                    if (d <= px.depth)
                        continue;
                    px.depth = d;
                    if (shade) {
                        px.m = {tri.a.m.c * w + tri.b.m.c * u + tri.c.m.c * v, tri.a.m.kind};
                        px.n = unit(camera.vec(tri.a.n * w + tri.b.n * u + tri.c.n * v));
                        if (px.n.z < 0)
                            px.n = -px.n;
                    }
                }
        }
    }
    float occlusion(int x, int y, Pixel p) const {
        float sum = 0;
        for (int i = 0; i < 16; i++) {
            float r = .8f + .54f * i;
            int dx = roundf(cosf(i * 2.4f) * r * scale), dy = roundf(sinf(i * 2.4f) * r * scale);
            if (min(x + dx, y + dy) < 0 || max(x + dx, y + dy) >= width)
                continue;
            float dz = buffer[(y + dy) * width + x + dx].depth - p.depth;
            if (dz < -9 || dz > 25)
                continue;
            V diff = {dx / scale, -dy / scale, dz};
            sum += sat(dot(unit(diff), p.n) - .08f) * sat(1 - norm(diff) * .04f);
        }
        return max(.36f, 1 - sum * .086f);
    }
    float shadow(V pos) const {
        V q = project(pos);
        float w = 0, sum = 0;
        int x = roundf(q.x), y = roundf(q.y);
        if (min(x, y) < 2 || max(x, y) + 2 >= width)
            return 1;
        for (int j = -2; j <= 1; j++)
            for (int i = -2; i <= 1; i++) {
                float pen = (2 - abs(q.x - x - i - .5f)) * (2 - abs(q.y - y - j - .5f));
                w += pen;
                float d = buffer[(y + j) * width + x + i].depth;
                sum += pen * ease(.18f, 1.2f, d - q.z);
            }
        return 1 - sum / w;
    }
};
V light(V p, V n, Mat m, float shadow, float ao) {
    float k = dot(n, sun), rim = powf(1 - n.z, 2.5f), top = n.y;
    float sky = .5f + .5f * top;
    float fill = sat(dot(n, V{.85f, .4f, -.3f}));
    V cold = {.37f, .56f, .78f}, warm = {1, .9f, .75f};
    float soft = m.kind == skin ? .35f : .15f;
    float direct = sat((k + soft) / (1 + soft)) * (.1f + .9f * shadow);
    V amb = V{.39f, .43f, .55f} + sky * V{.19f, .24f, .25f};
    if (m.kind == skin)
        amb = V{.61f, .49f, .51f} + sky * V{.17f, .18f, .16f};
    V diff = m.c * (amb + warm * (.58f * direct) + cold * (fill * .26f));
    V spec = V{.41f, .82f, 1.f} * (rim * (.13f + .34f * fill + .1f * top));
    float ndh = sat(dot(n, halfLight)), s = powf(ndh, 20.f) * shadow;
    if (m.kind == metal || m.kind == blade || m.kind == gem) {
        V refl = n * (2 * n.z) - Z;
        float t = refl.y - .32f * refl.x + .1f * sinf(.2f * p.x + .09f * p.y);
        float env = .35f + .22f * t + .5f * ease(.06f, .19f, t) + .53f * ease(.21f, .025f, abs(t + .38f)) +
                    .36f * ease(.18f, .05f, abs(t - .62f));
        diff = m.c * (env + .35f * direct + .18f * fill) * (.76f + .24f * shadow);
        spec = spec * 1.3f + warm * (s * .42f + 1.35f * powf(s, 5)) +
               cold * (.8f * powf(fill, 14.f) + .16f * ease(.07f, .0f, abs(t + .45f)));
        if (m.kind == gem || m.kind == blade)
            diff = diff * .67f + m.c * (m.kind == blade ? .59f : .74f);
    } else if (m.kind == hair) {
        float sheen = powf(sat(1 - abs(n.y - .25f)), 5);
        spec = spec * 1.3f + V{.48f, .95f, 1} * (s * .44f + sheen * (.1f + .19f * direct) + .18f * fill * fill);
    } else if (m.kind == skin) {
        spec = spec * .55f + warm * (s * .112f);
    } else if (m.kind == ink) {
        spec = {};
    } else {
        spec = spec * .72f + cold * (s * (m.kind == fabric ? .18f : .07f) + .12f * powf(fill, 3));
    }
    return diff * ao + spec * (ao * ao);
}
struct Frame {
    int w, h, ox, oy;
    vector<uint8_t> bytes;
    void save(string path, float q) {
        uint8_t *data;
        size_t length = WebPEncodeRGBA(bytes.data(), w, h, w * 4, q, &data);
        if (!length)
            throw runtime_error("Encoding failed");
        ofstream(path, ios::binary).write((char *)data, length);
        WebPFree(data);
    }
};
Frame render(const Model &m, float angle, float scale, int samples, float tilt) {
    int size = int(scale * 450) * samples;
    Basis cam = Basis{}.lean(tilt).yaw(angle);
    cam.o = -cam.vec(Y * 88);
    V r = unit(cross(Y, sun)), up = cross(sun, r);
    auto toSun = [&](V v) -> V { return {dot(v, r), dot(v, up), dot(v, sun)}; };
    Basis key{toSun(cam.o), toSun(cam.x), toSun(cam.y), toSun(cam.z)};
    int dim = min(1440, size);
    Screen depth(dim, dim / 450.f), screen(size, scale * samples);
    depth.draw<false>(m, key);
    screen.draw<true>(m, cam);
    int x0 = size, y0 = size, x1 = 0, y1 = 0;
    for (int i = 0; i < size * size; i++)
        if (screen.buffer[i].depth > -1e5) {
            x0 = min(x0, i % size);
            x1 = max(x1, i % size);
            y0 = min(y0, i / size);
            y1 = max(y1, i / size);
        }
    if (min(x0, y0) < 2 || max(x1, y1) >= size - 2)
        throw runtime_error("Clipped frame");
    x0 = x0 / samples - 1;
    y0 = y0 / samples - 1;
    int w = x1 / samples - x0 + 2, h = y1 / samples - y0 + 2;
    V origin = screen.project(cam.o);
    Frame f{w, h, int(round(origin.x / samples)) - x0, int(round(origin.y / samples)) - y0,
            vector<uint8_t>(w * h * 4)};
    for (int j = 1; j < h - 1; j++)
        for (int i = 1; i < w - 1; i++) {
            int n = 0;
            V sum;
            for (int v = 0; v < samples; v++)
                for (int u = 0; u < samples; u++) {
                    int x = (x0 + i) * samples + u, y = (y0 + j) * samples + v;
                    auto px = screen.buffer[y * size + x];
                    if (px.depth < -1e5)
                        continue;
                    V p = screen.unproject(x, y, px.depth);
                    sum = sum +
                          light(p, px.n, px.m, depth.shadow(toSun(p + px.n * .28f)), screen.occlusion(x, y, px));
                    n++;
                }
            if (n) {
                auto ch = [&](float c) { return uint8_t(roundf(255 * sat(c / n))); };
                auto dest = &f.bytes[4 * (i + j * w)];
                dest[0] = ch(sum.x);
                dest[1] = ch(sum.y);
                dest[2] = ch(sum.z);
                dest[3] = roundf(255.f * n / (samples * samples));
            }
        }
    return f;
}
#include "atlas.hpp"
