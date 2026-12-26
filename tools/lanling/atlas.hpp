// 每个朝向单独打包。按高度排列，四周留出透明边距，双线性采样不会串帧。
struct Clip {
    string name;
    int count;
    bool loop;
};
const vector<Clip> clips = {{"idle", 16, true},  {"walk", 20, true},  {"run", 20, true},   {"cut", 12, false},
                            {"dash", 11, false}, {"spin", 11, false}, {"wave", 11, false}, {"hurt", 5, false}};
constexpr int directions = 16;
constexpr float density = 1.5f, pitch = .323f;
string pack(int direction, const Clip &clip, string directory) {
    struct Cell {
        Frame frame;
        int x = 0, y = 0;
    };
    vector<Cell> cells;
    Model m;
    m.tris.reserve(185000);
    for (int i = 0; i < clip.count; i++) {
        m.tris.clear();
        m.pose(clip.name, float(i) / (clip.loop ? clip.count : clip.count - 1));
        cells.push_back({render(m, tau * direction / directions, density, 2, pitch)});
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
    out.save(directory + "/" + clip.name + "-" + to_string(direction) + ".webp", 95);
    string json = "[";
    for (auto &c : cells) {
        auto &f = c.frame;
        if (json.size() > 1)
            json += ",";
        json += "[" + to_string(c.x) + "," + to_string(c.y) + "," + to_string(f.w) + "," + to_string(f.h) + "," +
                to_string(f.ox) + "," + to_string(f.oy) + "]";
    }
    return json + "]";
}
int main(int argc, char **argv) {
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
                        sheets[i] += clip.name + ":" + pack(i, clip, dir) + ",";
                    sheets[i] += "}";
                    cerr << "Rendered direction " << i << endl;
                }
            });
        for (auto &worker : pool)
            worker.join();
        ofstream js(dir + "/frames.js");
        js << "// 离线烘焙生成。帧数据依次为图集左、上、宽、高、脚底横纵坐标。\n"
           << "const lanlingAtlas = { density: " << density << ", frames: [\n";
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
    cout << m.tris.size() << " triangles " << f.w << "x" << f.h << " pivot " << f.ox << " " << f.oy << endl;
}
