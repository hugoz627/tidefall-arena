// 颜料表依次为甲片、底衣、中层、亮边、宝石、肤色、发根、发梢。
Model::Model() {
    if (const char *value = getenv("TIDE_HERO"))
        kind = stoi(value);
    if (kind < 0 || kind > 5)
        throw invalid_argument("Unknown hero");
    if (!kind)
        return;
    constexpr int colors[][8] = {
        {0xa23b20, 0x44172a, 0xd63116, 0xff9b20, 0xffdb4c, 0xd38359, 0xae2111, 0xff731c},
        {0x935438, 0x243042, 0x365667, 0xf69a37, 0xffc440, 0x9c583c, 0x282538, 0x753428},
        {0x9037ac, 0x29174e, 0x7446bb, 0xe2bbff, 0xff8bfa, 0xffcea9, 0xb3a8e6, 0xfff3ff},
        {0x43733a, 0x124337, 0x339556, 0xc2f459, 0xffbd2f, 0xf2ab79, 0x15543d, 0x7fa82f},
        {0x634672, 0x20162d, 0x433669, 0xdc2655, 0xff266a, 0xb47966, 0x24183e, 0xbb1d4d}};
    auto c = colors[kind - 1];
    plate = {c[0], metal};
    navy = {c[1], velvet};
    blue = {c[2], fabric};
    sea = {c[3], fabric};
    jade = {c[4], gem};
    flesh = {c[5], skin};
    tress = {c[6], hair};
    aqua = {c[7], hair};
}
void Model::crown(Basis b, float motion, float wave) {
    if (kind == 2) {
        // 礁魁的铸铜面盔与礁枝，眼缝藏在眉梁下。
        loft(b, plate, {{11, 11, 12}, {15, 12, 12}, {22, 9, 10}, {25, 1, 2}}, 8, .04f);
        hoop(b.local({0, 12, 0}), 11, 12, .86f, gilt);
        loft(b, navy, {{-3, 4, 6, 5}, {1, 9, 11, 3}, {6, 10, 12, 1}, {8, 9, 11, 1}}, 7, .08f);
        for (float s : {-1.f, 1.f}) {
            strand({b(0, 10, 13), b(5 * s, 10, 12), b(11 * s, 13, 6)}, {1, 1.2f, 0}, jade, b.y);
            strand({b(0, 7, 14), b(8 * s, 6, 10), b(11 * s, 15, 0)}, {1, 3, 5}, gold, b.y);
            for (int i = 0; i < 3; i++)
                strand({b(7 * s, 15, -2), b((13 + i) * s, 19, 1 - i * 5),
                        b((16 + i * 2) * s, 29 - i * 3, -1 - i * 5)},
                       {4, 3, 0}, i == 0 ? gold : bronze, b.z);
            for (int j = 0; j < 4; j++)
                cord({b(s * (2 + j * 2), 7, 14 - j), b((1 + j) * s, -2, 12 - j)}, .49f, gilt);
        }
        stone(b.local({0, 16, 12}), 3.6f);
        return;
    }
    if (kind == 5) {
        // 双尖兜帽、折角面罩和眉羽。
        loft(b, navy, {{12, 12, 13, -1}, {18, 12, 13, -1}, {24, 9, 10, -3}, {27, 1, 2, -6}}, 5, .04f);
        loft(b, black, {{-4, 6, 7, 3}, {1, 9, 10, 2}, {6, 10, 11, 1}, {7, 9, 11, 1}});
        for (float s : {-1.f, 1.f}) {
            strand({b(0, 12, 13), b(8 * s, 15, 9), b(12 * s, 7, 3), b(12 * s, -4, 0)}, {1, 4, 4, 6}, blue,
                   b.z);
            strand({b(4 * s, 15, 2), b(12 * s, 21, 1), b(19 * s, 30, -7)}, {5, 4, 0}, plate, b.y);
            strand({b(0, 12, 13), b(9 * s, 16, 11), b(15 * s, 22, 3)}, {1.2f, 2.5f, 0}, steel, b.z);
            strand({b(1 * s, 9, 10), b(4 * s, 9, 10), b(8 * s, 10, 8)}, {.4f, 1, 0}, jade, b.y);
            strand({b(0, -2, 14), b(s * 7, 5, 12), b(s * 10, 9, 4)}, {1, 1.7f, 0}, sea, b.z);
        }
        return;
    }
    for (float s : {-1.f, 1.f}) {
        for (int i = 0; i < 5; i++) {
            float x = i;
            strand({b(-s * 2, 21, 5), b((3 + x) * s, 19 - x * .7f, 10 - x * .72f),
                    b((7 + .91f * x) * s, 12 - x, 7 - x),
                    b((9 + .82f * x) * s, (kind == 3 ? -11 : 4) - x * 2, 3 - x + wave * 2)},
                   {2.4f, 3, 2.6f, .01f}, i == 2 ? aqua : tress.shade(1 + .1f * i), b.x, .73f);
        }
        if (kind == 1) {
            for (int j = 0; j < 5; j++) {
                float i = j;
                strand(
                    {b(5 * s, 11, 4), b(11 * s, 13 + 2 * i, 4 - i), b((15 + i) * s, 18 + 3 * i, -7 - i * 2)},
                    {2, 2.9f, 0}, j % 2 ? gold : sea, b.z, .46f);
            }
            stone(b.local({10 * s, 11, 4}).yaw(s * .91f), 2.86f);
        } else if (kind == 3) {
            // 星冠与披肩长发。
            for (int j = 0; j < 6; j++) {
                float x = 2 + j * 1.6f;
                strand({b(s * x, 15, -5), b(s * x, 5, -12), b(s * (x + 2), -18, -17 - motion * 15),
                        b(s * (x + 4) + wave * 6, -44 + motion * 16, -23 - motion * 31),
                        b(s * (x + 8) + wave * 12, -62 + motion * 22 + j * 2, -29 - motion * 36)},
                       {3, 4, 4, 3, .04f}, j % 3 ? aqua : tress, b.x, .64f);
            }
            strand({b(0, 14, 12), b(9 * s, 17, 8), b(17 * s, 27, 0), b(13 * s, 36, -4)},
                   {.72f, 2.5f, 2, .03f}, gilt, b.x);
            for (int i = 0; i < 3; i++)
                bead(b((10 + i * 2) * s, 14 + i * 3, 9 - i * 2), 1.3f, jade);
        } else {
            Basis bun = b.local({12 * s, 15, -6});
            orb(bun, {8, 9, 9}, tress);
            for (int i = 0; i < 6; i++) {
                float a = tau * i / 6;
                V tip = bun(s * 13 * cosf(a), 12 + 10 * sinf(a), -8 + 7 * cosf(a));
                strand({bun.o, mix(bun.o, tip, .61f) + b.y * 2, tip}, {1, 4, 0}, i % 2 ? sea : blue, b.x,
                       .45f);
                orb(bun.local({4 * cosf(a), 4 * sinf(a), 7}).roll(a), {4, 2.14f, 1.6f}, white);
            }
            bead(bun(0, 0, 8), 2.85f, jade);
            cord({bun(4 * s, 0, 1), bun(5 * s, -13, 3), bun(s * (5 + wave * 3), -21, 5)}, .45f, gold);
            bead(bun(s * (5 + wave * 3), -21, 5), 2.5f, gilt);
        }
    }
    if (kind == 1) {
        // 高束火羽往后分叉，避免与弓弦重叠。
        for (int i = -5; i <= 5; i++) {
            float x = i;
            strand({b(0, 17, -3), b(x, 25, -11), b(x * 2, 30 - abs(x) * 2, -23),
                    b(3 * x + wave * 4, 23 - abs(x) * 3 + motion * 10, -37),
                    b(4 * x + wave * 9, 14 - abs(x) * 5 + motion * 22, -48 - motion * 15)},
                   {4, 4, 3.9f, 3, .03f}, i % 2 ? tress : aqua, b.x, .65f);
        }
    }
    stone(b.local({0, 15, 11}), kind == 3 ? 2.62f : 1.8f);
}

void Model::pauldron(Basis b, float s) {
    if (kind == 2) {
        for (int j = 0; j < 3; j++) {
            auto shell = b.local({(4 - j) * s, 4.f - j * 5, 0});
            orb(shell, {15.f - j, 10, 16.f - j}, j ? plate : gold);
            hoop(shell, 15 - j, 16 - j, .96f, gilt);
        }
        for (int i = -1; i <= 1; i++)
            strand(
                {b(5 * s, 9, 6 * i), b(12 * s, 15, 7 * i), b((19 - abs(i) * 3) * s, 22 - 3 * abs(i), 9 * i)},
                {6, 4, .01f}, i ? bronze : gilt, b.z, .83f);
        stone(b.local({7 * s, 4, 14}), 5);
        return;
    }
    if (kind == 1 && s > 0) {
        hoop(b.local({0, -2, 0}), 9, 10, 1.5f, gold);
        return;
    }
    orb(b, {10, 8, 10}, kind == 3 ? white : plate);
    for (int i = 0; i < 4; i++) {
        V tip = b(s * (kind == 5 ? 24 : 16), (kind == 4 ? -13 : kind == 3 ? 18 : 9) - 2 * i, 4 - i * 8);
        strand({b(s * 2, 4, 6 - 3 * i), b(s * 10, 6 - i, 5 - i * 5), tip}, {2, kind == 4 ? 6.f : 4.f, .02f},
               i % 2 ? blue : sea, b.z, .48f);
        cord({b(s * 2, 6, 6 - 3 * i), b(s * 10, 8 - i, 5 - i * 5), tip}, .36f, gilt);
    }
    stone(b.local({4 * s, 1, 9}), 3.15f);
}

void Model::tunic(Basis b) {
    const bool tank = kind == 2;
    loft(b, navy,
         {{-6, 13, 10},
          {2, 17, 12},
          {19, 14, 10},
          {31, 16, 11},
          {41, 20, 13, 1},
          {48, 21, 13},
          {52, 18, 9},
          {56, 8, 6}},
         8, .025f);
    loft(b, flesh, {{51, 7, 6}, {60, 5, 5}, {65, 6, 6}});
    // 内衫、腰甲和覆胸，弧形衣片之间保留明暗折线。
    for (int j = 0; j < (tank ? 5 : 3); j++) {
        auto layer = [&](float u, float v) {
            float a = tau * u;
            float y = 8 + j * 8 + v * 10 + cosf(3 * a) * 2;
            float w = (tank ? 21 : 15) + max(0.f, y - 20) * .23f + 1 - v;
            return b(w * sinf(a), y, (w * .7f + 1) * cosf(a));
        };
        sheet(44, 8, layer, j % 2 ? plate : blue, true);
        tube([&](float t) { return layer(t, 0); }, .61f, gilt, 44);
    }
    if (tank) {
        orb(b.local({0, 37, 1}), {24, 19, 17}, navy);
        for (float s : {-1.f, 1.f}) {
            strand({b(0, 26, 19), b(s * 11, 38, 17), b(s * 21, 49, 9)}, {3, 8, 5}, gold, b.x);
            strand({b(0, 31, 20), b(s * 11, 42, 17), b(s * 19, 48, 9)}, {2, 5, 3}, plate, b.x);
        }
        stone(b.local({0, 40, 19}), 6);
    } else {
        for (float s : {-1.f, 1.f}) {
            vector<V> edges = {b(5 * s, 54, -5), b(13 * s, 50, 8), b(8 * s, 40, 15), b(1 * s, 32, 15),
                               b(-s * 13, 20, 9)};
            strand(edges, {4, 6, 5, 3, 2}, kind == 3 || kind == 4 ? white : blue, b.x, .39f);
            for (V &p : edges)
                p = p + b.z * 1.9f;
            cord(edges, .71f, gilt);
        }
        stone(b.local({0, 38, 16}), 3.8f);
    }
    if (kind == 1) {
        // 箭筒贴在背侧，箭羽探出左肩。
        Basis pack = b.local({0, 15, -17}).roll(-.37f);
        loft(pack, black, {{0, 5, 6}, {43, 7, 7}});
        for (float y : {2.f, 39.f, 42.f})
            hoop(pack.local({0, y, 0}), 7, 7, .76f, gold);
        for (int i = -2; i <= 2; i++) {
            float top = 59 + i * 2;
            V a = pack(i * 2, 42, 0), tip = pack(i * 4, top, 0);
            cord({a, tip}, .64f, gilt);
            strand({mix(a, tip, .58f), tip, tip + Y * 3}, {.4f, 2.41f, .1f}, sea, b.x);
        }
    } else if (kind == 5) {
        for (int i = 0; i < 3; i++) {
            auto collar = b.local({0, 52.f + 3 * i, 0}).roll(.15f * i - .16f);
            loft(collar, i == 1 ? blue : sea, {{-4, 18, 12}, {1, 19, 14}, {4, 14, 11}}, 8, .085f);
        }
    } else if (kind == 3) {
        // 双轨月轮立在背后。
        Basis dial = b.local({0, 54, -21}).lean(pi / 2);
        hoop(dial, 36, 36, 1.45f, gold);
        hoop(dial, 32, 32, .73f, gilt);
        for (int j = 0; j < 12; j++) {
            auto q = dial.yaw(tau * j / 12);
            strand({q(0, 0, 31), q(0, 0, 36), q(0, 0, j % 3 ? 39 : 46)}, {0, 2, 0}, j % 3 ? gilt : jade, q.x);
        }
    } else if (kind == 4) {
        for (float s : {-1.f, 1.f})
            for (int j = 0; j < 3; j++) {
                V a = b(0, 38 + j * 2, 15), y = b(s * (12 + j * 4), 47 - j * 4, 11);
                strand({a, mix(a, y, .56f) + b.z * 3, y}, {.2f, 4, 0}, j == 1 ? sea : blue, b.y, .58f);
            }
    }
    hoop(b.local({0, 55, 0}), 9, 8, .86f, gold);
}

void Model::mantle(Basis b, float wave, float motion, float spin) {
    // 五种不同片数与剪裁的裙摆。背片归腿层，正面垂片与腰封归躯干。
    int count = kind == 1 ? 7 : kind == 2 ? 8 : kind == 3 ? 9 : kind == 4 ? 12 : 5;
    for (int i = 0; i < count; i++) {
        float a = tau * (i + .5f) / count;
        if (cosf(a) > .4f && kind != 4)
            continue;
        if (kind == 5 && cosf(a) > -.25f)
            continue;
        float len = kind == 1   ? 35 - 22 * cosf(a)
                    : kind == 2 ? 29
                    : kind == 3 ? 60 - 16 * cosf(a)
                    : kind == 4 ? 37
                                : 58;
        float sweep = kind == 4 ? 23 : kind == 5 ? 13 : kind == 2 ? 7 : 15;
        auto leaf = [&](float u, float v) {
            float t = (u - .5f) * 2;
            float width = kind == 2 ? 1.f : kind == 3 ? 1.15f : 1.31f - .95f * powf(v, 4);
            float theta = a + t * pi / count * width;
            float r = 18 + v * sweep + sin(v * pi) * 3 + cosf(4 * t) * v;
            float delay = v * v * (motion * 32 + 5 * sinf(i * 2 + wave));
            float y = 10 - len * v + (.28f * len * t * t + delay * .5f) * v;
            float z = (r * .81f) * cosf(theta) - delay;
            return b(r * sinf(theta) + v * v * (spin * 24 + wave * 6), y, z);
        };
        sheet(18, 18, leaf, i % 2 ? blue : kind == 2 ? plate : kind == 4 ? sea : navy);
        for (float k : {0.f, 1.f})
            tube([&](float v) { return leaf(k, v); }, .54f, gold);
        tube([&](float u) { return leaf(u, .96f); }, .66f, kind == 5 ? sea : gilt);
        strand({leaf(.5f, .16f), leaf(.5f, .7f), leaf(.5f, .93f)}, {.5f, 2, 0}, kind == 2 ? gold : sea, b.x);
    }
    split = tris.size();
    loft(b, black, {{3, 19, 15}, {10, 20, 16}, {16, 18, 14}});
    for (float h : {4.f, 14.f})
        hoop(b.local({0, h, 0}), 19, 15, .88f, gilt);
    for (int i = -2; i <= 2; i++) {
        auto buckle = b.yaw(i * .48f).local({0, 9, 16});
        stone(buckle, i ? 2.8f : 4.71f);
        if (kind == 4 && abs(i) == 2) {
            Basis jar = buckle.local({0, -11, 1});
            orb(jar, {5, 6, 5}, jade);
            hoop(jar.local({0, 4, 0}), 4, 4, 1, gold);
        }
    }
    for (float s : {-1.f, 1.f}) {
        float len = kind == 3 ? 58 : kind == 2 ? 28 : kind == 5 ? 15 : 24;
        auto flap = [&](float u, float v) {
            float w = kind == 2 ? 1 : 1 - v * v * .7f;
            return b(s * (9 + (u - .5f) * 17 * w + v * 3) + v * wave * 4, 7 - len * v + 4 * abs(u - .5f),
                     17 - 6 * u + 8 * v + motion * v * 18);
        };
        sheet(12, 16, flap, kind == 2 ? plate : kind == 3 || kind == 4 ? white : blue);
        for (float u : {0.f, 1.f})
            tube([&](float v) { return flap(u, v); }, .55f, gilt);
        tube([&](float u) { return flap(u, .92f); }, .55f, gold);
        if (kind == 5) {
            strand({b(4 * s, 52, -8), b(16 * s, 48, -21), b(34 * s + wave * 9, 26 + motion * 12, -48),
                    b(46 * s + wave * 17, 2 + motion * 30, -67 - motion * 23)},
                   {5, 8, 5, .01f}, s < 0 ? sea : blue, b.x, .22f);
        }
    }
}

void Model::weapon(Basis base, V hand, V other, V dir, V offDir) {
    auto pole = [&](Basis b, float a, float end, float r) {
        loft(b, navy, {{a, r, r}, {end, r, r}});
        for (float t : {a, a + 4, 8.f, 11.f, end - 5, end})
            hoop(b.local({0, t, 0}), r + .3f, r + .3f, .64f, gilt);
    };
    Basis b = axis(hand, hand + dir, base.z);
    if (kind == 1) {
        b = b.yaw(.97f * (1 - pulse - drawString));
        // 反曲弓。放箭前弦扣右手，出手后弦回弹到弓把后方。
        for (float s : {-1.f, 1.f}) {
            V tip = b(0, s * 68, -19);
            vector<V> arm = {b.o, b(0, s * 22, 6), b(0, s * 42, 1), b(0, s * 60, -18), tip};
            strand(arm, {2, 3.9f, 3.6f, 1.79f, .91f}, gold, b.z, .75f);
            for (auto &p : arm)
                p = p + b.z * 1.37f;
            strand(arm, {1, 3, 2, .8f, .3f}, blue, b.z);
            for (int j = 0; j < 3; j++)
                strand({b(0, s * (16 + j * 7), 7), b(0, s * (26 + j * 8), 11),
                        b(0, s * (37 + j * 7), 19 - j * 3)},
                       {2, 3, 0}, j == 2 ? jade : sea, b.x);
            cord({tip, mix(b(0, 0, -19), other, drawString)}, .47f, white);
        }
        if (drawString > .15f) {
            V end = hand + unit(hand - other) * 24;
            cord({other, end}, .74f, white);
            strand({hand, end, end + unit(hand - other) * 8}, {1, 3, 0}, jade, base.y);
        }
        return;
    }
    if (kind == 2) {
        // 贝壳塔盾与锚锤，盾缘厚包边和中央晶体分别受光。
        Basis shield = base.local({}).yaw(.43f);
        shield.o = other + shield.z * 9;
        for (int j = 0; j < 3; j++) {
            auto facet = [&](float u, float v) {
                float y = v * 89 - 49;
                float w = (32 - j * 4) * (.34f + .66f * ease(0, .35f, v)) * (1 - .31f * ease(.8f, 1, v));
                float x = 2 * u - 1;
                return shield(w * x, y + abs(x) * 8 - 4 * j, 10 * (1 - abs(x)) + 4 * j);
            };
            sheet(10, 22, facet, j == 0 ? gold : j == 1 ? navy : plate);
            for (float k : {0.f, 1.f}) {
                tube([&](float t) { return facet(k, t); }, 1.5f, gilt);
                tube([&](float t) { return facet(t, k); }, 1.35f, gold);
            }
        }
        for (float s : {-1.f, 1.f})
            for (int j = 0; j < 3; j++) {
                strand({shield(0, 2, 19), shield(13 * s, 13 + j * 5, 16),
                        shield((23 - j * 4) * s, 17 + j * 9, 13)},
                       {1, 3, 0}, j == 1 ? steel : gilt, shield.y, .53f);
                cord({shield(0, -27, 20), shield(s * 12, -9, 16), shield(s * 16, 4, 15)}, .82f, gold);
            }
        stone(shield.local({0, 2, 19}), 10);
        pole(b, -26, 34, 3);
        loft(b, plate, {{24, 6, 6}, {29, 14, 14}, {46, 15, 15}, {50, 7, 7}, {54, 3, 3}}, 7, .09f);
        for (float s : {-1.f, 1.f})
            strand({b(0, 34, 0), b(s * 19, 39, 0), b(s * 25, 48, 0), b(s * 19, 57, 0)}, {8, 7, 5, 0}, gold,
                   b.z);
        orb(b.local({0, 54, 0}), {5, 2, 5}, jade);
        orb(b.local({0, 24, 0}), {8, 2, 8}, bronze);
        for (float y : {29.f, 44.f})
            hoop(b.local({0, y, 0}), 15, 15, 1.46f, gilt);
        return;
    }
    if (kind == 3) {
        pole(b, -36, 32, 2.25f);
        Basis star = b.local({0, 57, 0});
        for (int i = 0; i < 3; i++) {
            Basis ring = star.yaw(i * 1.05f + pulse).lean(pi / 2 + .47f * i);
            hoop(ring, 26 - i * 3, 26 - i * 3, 1.28f, i ? gilt : steel);
            bead(ring(0, 0, 26 - i * 3), 3.4f, jade);
        }
        orb(star, {9, 14, 9}, jade);
        for (float s : {-1.f, 1.f})
            strand({b(0, 29, 0), b(19 * s, 42, 0), b(23 * s, 61, 0), b(13 * s, 82, 0)}, {3, 4, 2.5f, 0}, gilt,
                   b.x);
        return;
    }
    if (kind == 4) {
        pole(b, -71, 49, 2.21f);
        strand({b(0, 46, 0), b(-7, 69, 0), b(5, 79, 0), b(22, 73, 0), b(25, 62, 0)}, {2, 4, 4, 2, 1}, gold,
               b.x);
        for (int i = 0; i < 7; i++) {
            auto leaf = b.yaw(i * 2.4f);
            strand({leaf(0, 27 + 5 * i, 0), leaf(13, 35 + i * 5, 0), leaf(23, 48 + i * 5, 0)}, {1, 6, .1f},
                   i % 2 ? blue : sea, leaf.z, .42f);
        }
        Basis bell = b.local({24, 57, 0}).roll(.21f * pulse);
        loft(bell, gilt, {{-11, 10, 10}, {-4, 6, 6}, {3, 5, 5}, {6, 1, 1}});
        hoop(bell.local({0, -10, 0}), 10, 10, 1, bronze);
        bead(bell(0, -13, 0), 4, jade);
        return;
    }
    // 夜枭两把内弯反刃的刃脊与亮色开锋。
    for (float s : {-1.f, 1.f}) {
        V p = s < 0 ? hand : other, d = s < 0 ? dir : offDir;
        Basis knife = axis(p, p + d, base.y);
        pole(knife, -10, 10, 1.86f);
        hoop(knife.local({0, 7, 0}), 8, 8, 1, gold);
        for (float side : {-1.f, 1.f}) {
            auto facet = [&](float u, float v) {
                float w = 1 - v * v;
                return knife((u - .5f) * 15 * w + 21 * v * v, 9 + 53 * v,
                             side * (1 - abs(u - .5f) * 2) * w * 2);
            };
            sheet(6, 27, facet, side > 0 ? steel : plate);
            tube([&](float t) { return facet(0, t); }, 1.08f, jade);
            tube([&](float t) { return facet(.51f, t); }, .63f, gilt);
        }
    }
}
