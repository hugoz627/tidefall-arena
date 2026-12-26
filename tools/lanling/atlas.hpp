#include "outline.hpp"
// 每个朝向单独打包。按高度排列，四周留出透明边距，双线性采样不会串帧。
struct Clip {
    string name;
    int count;
    bool loop;
};
const vector<Clip> clips = {{"idle", 16, true},  {"walk", 20, true},  {"run", 20, true},
                            {"cut", 12, false},  {"dash", 11, false}, {"spin", 11, false},
                            {"wave", 11, false}, {"hurt", 5, false},  {"strideCut", 12, false}};
constexpr int directions = 16;
constexpr float pitch = .323f;
const float density = Model{}.kind ? .82f : 1.12f;
string pack(int direction, const Clip &clip, string directory) {
    struct Cell {
        Frame frame;
        int x = 0, y = 0;
    };
    vector<Cell> cells;
    Model m, lower;
    vector<string> anchors;
    m.tris.reserve(185000);
    for (int i = 0; i < clip.count; i++) {
        m.tris.clear();
        m.pose(clip.name, float(i) / (clip.loop ? clip.count : clip.count - 1));
        // 俯视角保留面部细节，腿部向下逐渐过渡到地表纵深投影，鞋底与地面同基准。
        float angle = tau * direction / directions;
        Basis camera = Basis{}.lean(pitch).yaw(angle);
        lower.tris.assign(m.tris.begin(), m.tris.begin() + m.split);
        if (clip.name == "run" || clip.name == "walk") {
            for (size_t j = 0; j < m.legsEnd; j++) {
                auto &tri = lower.tris[j];
                for (auto v : {&tri.a, &tri.b, &tri.c}) {
                    float depth = Basis{}.yaw(angle).vec(v->p).z;
                    v->p.y -= (.61f - sinf(pitch)) * depth * ease(86, 13, v->p.y) / cosf(pitch);
                }
            }
        }
        m.tris.erase(m.tris.begin(), m.tris.begin() + m.split);
        V hip = camera.vec(m.pivot), foot = Basis{}.yaw(angle).vec(m.planted);
        auto fixed = [](float v) { return to_string(int(roundf(v * 100))); };
        anchors.push_back(fixed(hip.x) + "," + fixed(-hip.y) + "," + fixed(foot.x) + "," +
                          fixed(.61f * foot.z));
        cells.push_back({render(m, angle, density, 2, pitch)});
        if (clip.name != "strideCut")
            cells.push_back({render(lower, angle, density, 2, pitch)});
    }
    vector<Cell *> order;
    for (auto &c : cells)
        order.push_back(&c);
    stable_sort(order.begin(), order.end(), [](auto a, auto b) { return a->frame.h > b->frame.h; });
    int best = 1 << 30, width = 0, height = 0;
    for (int w = 700; w <= 2050; w += 16) {
        int x = 0, y = 0, row = 0;
        for (auto c : order) {
            if (x + c->frame.w > w) {
                y += row;
                x = row = 0;
            }
            x += c->frame.w + 2;
            row = max(row, c->frame.h + 2);
        }
        int h = y + row;
        if (h < 2300 && w * h < best) {
            best = w * h;
            width = w;
            height = h;
        }
    }
    if (!width)
        throw runtime_error("Atlas overflow");
    Frame out{width, height, 0, 0, vector<uint8_t>(4 * width * height)};
    int x = 0, y = 0, row = 0;
    for (auto c : order) {
        auto &f = c->frame;
        if (x + f.w > width) {
            y += row;
            x = row = 0;
        }
        c->x = x;
        c->y = y;
        for (int j = 0; j < f.h; j++)
            copy_n(f.bytes.data() + 4 * f.w * j, 4 * f.w, out.bytes.data() + 4 * ((y + j) * width + x));
        x += f.w + 2;
        row = max(row, f.h + 2);
    }
    out.save(directory + "/" + clip.name + "-" + to_string(direction) + ".webp", m.kind ? 86 : 89);
    string json = "[";
    int index = 0;
    for (auto &anchor : anchors) {
        if (index)
            json += ",";
        json += "[";
        for (int j = 0; j < (clip.name == "strideCut" ? 1 : 2); j++) {
            auto &c = cells[index++];
            auto &f = c.frame;
            for (auto k : {c.x, c.y, f.w, f.h, f.ox, f.oy})
                json += to_string(k) + ",";
        }
        json += anchor;
        int n = clip.name == "strideCut" ? 1 : 2;
        for (int j = index - n; j < index; j++)
            json += ",\"" + outline(cells[j].frame) + "\"";
        json += "]";
    }
    return json + "]";
}
int main(int argc, char **argv) {
    if (argc == 2 && string(argv[1]) == "--check") {
        // 在连续采样的剑刃中心线周围留出半刃宽，检测与衣摆网格顶点的最小间隙。
        Model m;
        for (string clip : {"cut", "strideCut", "spin", "dash", "wave"}) {
            float minimum = 1000, when = 0;
            for (int i = 0; i <= 88; i++) {
                m.tris.clear();
                m.pose(clip, i / 88.f);
                for (size_t j = m.legsEnd; j < m.clothEnd; j++) {
                    V p = m.tris[j].a.p - m.grip.o;
                    float d = norm(p - m.grip.y * clamp(dot(p, m.grip.y), 10.f, 106.f)) - 4.65f;
                    if (d < minimum) {
                        minimum = d;
                        when = i / 88.f;
                    }
                }
            }
            cout << clip << " clearance cm " << minimum << " phase " << when << endl;
            if (minimum < 0)
                return 2;
        }
        return 0;
    }
    if (argc == 2) {
        string dir = argv[1];
        filesystem::create_directories(dir);
        vector<thread> pool;
        atomic<int> next{0};
        vector<string> sheets(directions);
        for (int k = 0; k < 8; k++)
            pool.emplace_back([&] {
                for (int i = next++; i < directions; i = next++) {
                    sheets[i] = "{";
                    for (auto &clip : clips)
                        if (!Model{}.kind || clip.name != "strideCut")
                            sheets[i] += clip.name + ":" + pack(i, clip, dir) + ",";
                    sheets[i] += "}";
                    cerr << "Rendered direction " << i << endl;
                }
            });
        for (auto &worker : pool)
            worker.join();
        ofstream js(dir + "/frames.js");
        js << "// "
              "离线烘焙生成。上下层各为左、上、宽、高、原点横纵坐标，再记髋和支撑点投影（百分之一厘米）与轮廓"
              "。\n"
           << (Model{}.kind ? "tideAtlases[" + to_string(Model{}.kind) + "]" : "const lanlingAtlas")
           << " = { density: " << density << ", frames: [\n";
        for (auto &data : sheets)
            js << data << ",\n";
        js << "] }\n";
        return 0;
    }
    if (argc < 6)
        return 1;
    Model m;
    m.pose(argv[2], atof(argv[3]));
    Frame f = render(m, atof(argv[4]) * pi / 180, atof(argv[5]), 2, argc > 6 ? atof(argv[6]) : pitch);
    f.save(argv[1], 100);
    auto camera = Basis{}.lean(argc > 6 ? atof(argv[6]) : pitch).yaw(atof(argv[4]) * pi / 180);
    V face = camera.vec(m.focus) * atof(argv[5]);
    cout << m.tris.size() << " triangles " << f.w << "x" << f.h << " pivot " << f.ox << " " << f.oy << " "
         << f.ox + int(face.x) << " " << f.oy - int(face.y) << endl;
}
