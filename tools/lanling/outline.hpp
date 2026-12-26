// 沿可见像素的边走闭合环。仅保留外轮廓和较大的孔洞，减少运行时描边开销。
string outline(const Frame &f) {
    const int stride = f.w + 1;
    vector<unsigned char> edges(stride * (f.h + 1));
    const int delta[] = {1, stride, -1, -stride};
    auto opaque = [&](int x, int y) { return f.bytes[4 * (x + y * f.w) + 3] > 100; };
    for (int y = 1; y < f.h - 1; y++)
        for (int x = 1; x < f.w - 1; x++) {
            if (!opaque(x, y))
                continue;
            int p = y * stride + x;
            if (!opaque(x, y - 1))
                edges[p] |= 1;
            if (!opaque(x + 1, y))
                edges[p + 1] |= 2;
            if (!opaque(x, y + 1))
                edges[p + 1 + stride] |= 4;
            if (!opaque(x - 1, y))
                edges[p + stride] |= 8;
        }
    string path;
    for (int start = 0; start < int(edges.size()); start++) {
        while (edges[start]) {
            vector<V> line;
            int p = start;
            do {
                line.push_back({float(p % stride), float(p / stride), 0});
                if (!edges[p])
                    throw runtime_error("Open outline");
                int d = __builtin_ctz(edges[p]);
                edges[p] ^= 1 << d;
                p += delta[d];
            } while (p != start);
            if (line.size() < 36)
                continue;
            // 沿最大偏差递归分段，误差限制为约一个纹理像素。
            line.push_back(line.front());
            auto point = [&](V v) { return to_string(int(v.x)) + " " + to_string(int(v.y)); };
            function<void(int, int)> simplify = [&](int a, int b) {
                V d = unit(line[b] - line[a]);
                float error = 1.38f;
                int split = -1;
                for (int i = a + 1; i < b; i++) {
                    V q = line[i] - line[a];
                    float gap = norm(q - d * dot(q, d));
                    if (gap > error) {
                        error = gap;
                        split = i;
                    }
                }
                if (split < 0)
                    path += " " + point(line[b]);
                else {
                    simplify(a, split);
                    simplify(split, b);
                }
            };
            path += "M" + point(line.front());
            simplify(0, int(line.size()) - 1);
            path += "Z";
        }
    }
    return path;
}
