// 离线造型工具。单位为厘米，局部 +Y 朝上，+Z 朝前，-X 是剑手一侧。
#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
#include <functional>
#include <string>
using namespace std;
constexpr float pi = M_PI, tau = M_PI * 2;
float sat(float v) {
    return clamp(v, 0.f, 1.f);
}
float smooth(float v) {
    v = sat(v);
    return v * v * (3 - 2 * v);
}
float ease(float a, float b, float v) {
    return smooth((v - a) / (b - a));
}
struct V {
    float x = 0, y = 0, z = 0;
    V operator+(V v) const { return {x + v.x, y + v.y, z + v.z}; }
    V operator-(V v) const { return {x - v.x, y - v.y, z - v.z}; }
    V operator-() const { return {-x, -y, -z}; }
    V operator*(float k) const { return {x * k, y * k, z * k}; }
    V operator*(V v) const { return {x * v.x, y * v.y, z * v.z}; }
};
V operator*(float k, V v) {
    return v * k;
}
constexpr V X{1}, Y{0, 1}, Z{0, 0, 1};
float dot(V a, V b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}
V cross(V a, V b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
float norm(V a) {
    return sqrtf(dot(a, a));
}
V unit(V v) {
    return v * (1.f / max(.000001f, norm(v)));
}
template <class T> T mix(T a, T b, float t) {
    return a + (b - a) * t;
}
template <class T> T spline(const vector<T> &p, float u) {
    int n = int(p.size()) - 1;
    float x = sat(u) * n;
    int i = min(n - 1, int(x));
    float t = x - i;
    T a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n, i + 2)];
    return mix(b, c, t * t * (3 - 2 * t)) + ((c - a) * (1 - t) + (b - d) * t) * (.5f * t * (1 - t));
}
V rgb(int c) {
    return V{float(c >> 16), float(c >> 8 & 255), float(c & 255)} * (1 / 255.f);
}
struct Basis {
    V o = {}, x = X, y = Y, z = Z;
    V vec(V a) const { return a.x * x + a.y * y + a.z * z; }
    V operator()(V a) const { return o + vec(a); }
    V operator()(float a, float b, float c) const { return (*this)({a, b, c}); }
    Basis local(V a) const { return {(*this)(a), x, y, z}; }
    Basis yaw(float a) const {
        float c = cosf(a), s = sinf(a);
        return {o, x * c - z * s, y, z * c + x * s};
    }
    Basis lean(float a) const {
        float c = cosf(a), s = sinf(a);
        return {o, x, y * c + z * s, z * c - y * s};
    }
    Basis roll(float a) const {
        float c = cosf(a), s = sinf(a);
        return {o, x * c + y * s, y * c - x * s, z};
    }
};
Basis axis(V a, V b, V front = Z) {
    V y = unit(b - a), x = unit(cross(y, front));
    if (norm(x) < .1f)
        x = X;
    return {a, x, y, cross(x, y)};
}
enum Surface { fabric, velvet, metal, skin, hair, gem, blade, ink };
struct Mat {
    V c;
    Surface kind;
    Mat(int col = 0, Surface s = fabric) : c(rgb(col)), kind(s) {}
    Mat(V col, Surface s) : c(col), kind(s) {}
    Mat shade(float f) const { return {c * f, kind}; }
};
const Mat gold(0xfab453, metal), gilt(0xffdc8b, metal), bronze(0x9f5128, metal), steel(0x9ec1d8, metal),
    plate(0x276586, metal), black(0x152338, velvet), navy(0x163f61, velvet), blue(0x0c89a2, fabric),
    sea(0x1de2d1, fabric), white(0xe6f4ed, fabric), jade(0x33ffec, gem), flesh(0xffc199, skin),
    tress(0x086880, hair), aqua(0x17c4c6, hair);
struct Vertex {
    V p, n;
    Mat m;
};
struct Triangle {
    Vertex a, b, c;
};
using Field = function<V(float, float)>;
using Paint = function<Mat(float, float)>;
// 所有曲面直接计算连续法向，双面裁布，近景不画轮廓线。
struct Model {
    // 各职业共享骨段反解，衣料、肌肤、头饰和武器由各自的造型函数提供。
    int kind = 0;
    Mat plate = ::plate, black = ::black, navy = ::navy, blue = ::blue, sea = ::sea, white = ::white,
        jade = ::jade, flesh = ::flesh, tress = ::tress, aqua = ::aqua;
    float drawString = 0, pulse = 0;
    Model();
    void crown(Basis b, float motion, float wave);
    void tunic(Basis b);
    void mantle(Basis b, float wave, float motion, float spin);
    void pauldron(Basis b, float s);
    void weapon(Basis b, V hand, V other, V dir, V offDir);
    void role(string action, float t, V &root, V &hand, V &other, V &dir, V &offDir, V &lead, V &trail,
              float &waist, float &twist, float &lean, float &bank, float &turn, float &look, float &flow,
              float &wave);
    vector<Triangle> tris;
    // 按髋关节对齐上、下层。记录腿、衣摆与握剑点，用于烘焙和几何复核。
    size_t legsEnd = 0, split = 0, clothEnd = 0;
    V pivot, planted, focus;
    Basis grip;
    void sheet(int w, int h, Field pos, Paint paint, bool wrap = false) {
        int stride = w + 1;
        vector<Vertex> grid(stride * (h + 1));
        auto at = [&](int i, int j) -> Vertex & {
            return grid[clamp(j, 0, h) * stride + (wrap ? (i + w) % w : clamp(i, 0, w))];
        };
        for (int j = 0; j <= h; j++)
            for (int i = 0; i <= w; i++) {
                float u = float(i) / w, v = float(j) / h;
                at(i, j) = {pos(u, v), {}, paint(u, v)};
            }
        for (int j = 0; j <= h; j++)
            for (int i = 0; i <= w; i++)
                at(i, j).n = unit(cross(at(i + 1, j).p - at(i - 1, j).p, at(i, j + 1).p - at(i, j - 1).p));
        for (int j = 0; j < h; j++)
            for (int i = 0; i < w; i++) {
                auto a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
                tris.push_back({a, b, c});
                tris.push_back({a, c, d});
            }
    }
    void sheet(int w, int h, Field pos, Mat m, bool wrap = false) {
        sheet(w, h, pos, [=](float, float) { return m; }, wrap);
    }
    // 截面表记录高度、横半径、前后半径、深度偏移和横向偏移。
    struct Ring {
        float y, w, d, z = 0, x = 0;
        Ring operator+(Ring a) const { return {y + a.y, w + a.w, d + a.d, z + a.z, x + a.x}; }
        Ring operator-(Ring a) const { return {y - a.y, w - a.w, d - a.d, z - a.z, x - a.x}; }
        Ring operator*(float s) const { return {y * s, w * s, d * s, z * s, x * s}; }
    };
    void loft(Basis b, Mat m, vector<Ring> rings, int folds = 0, float amount = 0) {
        sheet(
            folds ? 40 : 24, 3 * (rings.size() - 1),
            [&](float u, float v) {
                Ring r = spline(rings, v);
                float a = u * tau, t = a * folds + v * 4 + 2 * sinf(a * 3 - v * 8);
                float f = 1 + amount * (sinf(t) + .38f * sinf(t * 2 + v * 9));
                return b(r.x + r.w * sinf(a) * f, r.y, r.z + r.d * cosf(a) * f);
            },
            m, true);
    }
    void orb(Basis b, V size, Mat m, int w = 16) {
        sheet(
            w, w / 2,
            [&](float u, float v) {
                float a = u * tau, t = (v - .5f) * 3.135f;
                return b(size * V{cosf(t) * sinf(a), sinf(t), cosf(t) * cosf(a)});
            },
            m, true);
    }
    void bead(V p, float r, Mat m) { orb({p}, {r, r, r}, m, 10); }
    // 从中心线扫出圆、扁椭圆或逐渐收尖的截面。沿线平行移动横轴。
    using Line = function<V(float)>;
    using Width = function<float(float)>;
    void sweep(Line p, Width width, Mat m, float depth = 1, V ref = X, int count = 12, int sides = 8) {
        vector<Basis> frames(count + 1);
        for (int i = 0; i <= count; i++) {
            float v = float(i) / count;
            V center = p(v), dir = unit(p(sat(v + .001f)) - p(sat(v - .001f)));
            V z = unit(cross(ref, dir));
            if (norm(z) < .5f)
                z = unit(cross(Z, dir));
            ref = unit(cross(dir, z));
            frames[i] = {center, ref, dir, z};
        }
        sheet(
            sides, count,
            [&](float u, float v) {
                return frames[roundf(v * count)].operator()(V{sinf(u * tau), 0, cosf(u * tau) * depth} *
                                                            max(.005f, width(v)));
            },
            m, true);
    }
    void tube(Line p, float r, Mat m, int count = 18) {
        sweep(p, [=](float) { return r; }, m, 1, unit(V{.2f, .75f, .34f}), count, 6);
    }
    void cord(vector<V> p, float r, Mat m, int count = 14) {
        tube([&](float t) { return spline(p, t); }, r, m, count);
    }
    void strand(vector<V> p, vector<float> r, Mat m, V ref = X, float d = .6, int count = 16) {
        sweep([&](float t) { return spline(p, t); }, [&](float t) { return spline(r, t); }, m, d, ref, count,
              10);
    }
    void hoop(Basis b, float w, float d, float r, Mat m) {
        tube([&](float t) { return b(sinf(t * tau) * w, 0, cosf(t * tau) * d); }, r, m, 30);
    }
    void stone(Basis b, float size);
    void head(Basis b, float motion, float wave, float spin);
    void armor(Basis b, float s);
    void jacket(Basis b);
    void sash(Basis b, float wave, float motion, float spin);
    void leg(Basis hip, float s, V foot, float pitch, float turn);
    void arm(Basis body, float s, V dest, V bladeDir, V guard);
    void sword(Basis b);
    void pose(string action, float t);
};
// 双段反解，给膝盖与肘窝各自的屈伸平面。
V joint(V a, V b, V bend, float l, float r) {
    V dir = unit(b - a);
    float d = max(.1f, norm(b - a)), h = (l * l - r * r + d * d) / (2 * d);
    return a + dir * h + unit(bend - dir * dot(dir, bend)) * sqrtf(max(0.f, l * l - h * h));
}
