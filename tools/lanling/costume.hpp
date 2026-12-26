// 澜翎。面部用颌骨、颧骨、眼窝与鼻梁连续过渡的横截面塑形。
void Model::stone(Basis b, float s) {
    orb(b, {s, .99f * s, .47f * s}, bronze);
    orb(b.local({0, 0, .2f * s}), {s * .94f, s * .96f, .42f * s}, gilt);
    orb(b.local({0, 0, .45f * s}), {s * .71f, s * .76f, .54f * s}, jade, 10);
    bead(b(-s * .18f, s * .26f, s * .97f), s * .11f, Mat(0xffffff, gem));
}
void Model::head(Basis b, float motion, float wave, float spin) {
    if (kind == 2)
        b.x = b.x * 1.14f;
    if (kind == 4) {
        b.y = b.y * .96f;
        b.x = b.x * 1.075f;
    }
    if (kind == 3) {
        b.x = b.x * .958f;
        b.y = b.y * 1.04f;
    }
    vector<Ring> profile = {{0, .35f, 1, 7.5f},
                            {.65f, 2.38f, 3.8f, 5.52f},
                            {2, 4.46f, 6.2f, 3.31f},
                            {4.7f, 6.63f, 8.65f, .98f},
                            {7.5f, 8.06f, 9.33f, .38f},
                            {9, 8.2f, 9.4f, .13f},
                            {11.2f, 8.22f, 9.87f, .26f},
                            {14, 8.3f, 9.7f, .22f},
                            {17.5f, 7.63f, 8.7f, .13f},
                            {20, 5, 5.5f},
                            {21, 1, 1}};
    auto face = [&](float u, float v) {
        auto r = spline(profile, v);
        float a = tau * u, y = r.y, x = r.w * sinf(a), z = r.z + r.d * cosf(a);
        if (cosf(a) > 0) {
            float ax = abs(x);
            auto bell = [](float t) { return expf(-t * t); };
            z += .6f * bell((ax - 4) / 3) * bell((y - 7) / 2) -
                 .23f * bell((ax - 3.7f) / 2) * bell((y - 9) / 1.3f) +
                 .49f * bell((ax - 3) / 3) * bell((y - 10.7f) / 1.1f) +
                 bell(x / (.85f + .45f * bell(y - 6.5f))) *
                     (1.43f * bell((y - 8) / 2.3f) + 1.02f * bell((y - 6.52f) / .86f)) +
                 .43f * bell(x / 2.15f) * bell((y - 3.73f) / 1.08f);
        }
        return b(x, y, z);
    };
    sheet(
        88, 61, face,
        [&](float u, float v) {
            auto r = spline(profile, v);
            float cheek =
                expf(-powf((abs(sinf(u * tau)) * r.w - 4.7f) * .36f, 2) - powf((r.y - 6.7f) * .4f, 2));
            return Mat(mix(flesh.c, rgb(0xf09976), cheek * .52f), skin);
        },
        true);
    Mat dark(0x172439, ink), lip(0xaa5247, skin);
    for (float s : {-1.f, 1.f}) {
        orb(b.local({s * 8.1f, 7.2f, .15f}).roll(-s * .32f), {1.52f, 2.9f, 1.54f}, flesh);
        orb(b.local({s * 8.86f, 7.2f, 1.f}), {.68f, 1.66f, .64f}, lip);
        Basis e = b.local({s * 3.66f, 8.87f, 8.66f})
                      .yaw(s * .42f)
                      .roll(s * (kind == 1   ? .26f
                                 : kind == 4 ? -.04f
                                             : .12f));
        if (kind == 4)
            e.y = e.y * 1.17f;
        auto lid = [&](float t, float h) {
            float x = 2 * t - 1;
            return e(s * 2.58f * x, (1 - x * x) * h, .6f - .47f * x * x);
        };
        sheet(22, 5, [&](float u, float v) { return lid(u, mix(-.67f, .72f, v)); }, Mat(0xfff5e6, skin));
        orb(e.local({-s * .27f, 0, .58f}), {.79f, .79f, .19f}, dark);
        orb(e.local({-s * .28f, -.12f, .62f}), {.65f, .64f, .22f}, kind ? jade : Mat(0x0d9395, gem));
        orb(e.local({-s * .26f, .11f, .78f}), {.43f, .55f, .11f}, dark);
        bead(e(-.22f - s * .26f, .24f, .88f), .17f, white);
        sweep([&](float t) { return lid(t, .74f) + e.z * .11f; },
              [](float t) { return .07f + .21f * sinf(t * pi * .77f); }, dark, .69f, b.y);
        tube([&](float t) { return lid(t, -.68f); }, .072f, lip);
        strand({b(s * 1.09f, 10.39f, 10.28f), b(s * 2.54f, 10.91f, 10.14f), b(s * 5.1f, 11.43f, 8.88f),
                b(s * 6.62f, 11.21f, 6.9f)},
               {.1f, .43f, .34f, 0}, dark, Y, .76f);
        orb(b.local({s * .88f, 6.16f, 9.87f}), {.58f, .44f, .65f}, flesh.shade(.93f));
        orb(b.local({s * .73f, 5.98f, 10.39f}), {.28f, .12f, .16f}, lip);
        strand({b(0, 4, 10.02f), b(.95f * s, 4.14f, 9.99f), b(2.18f * s, 4.21f, 9.11f)}, {.19f, .24f, .03f},
               lip, Y);
        strand({b(0, 3.73f, 10.08f), b(1.24f * s, 3.78f, 9.85f), b(2.18f * s, 4.21f, 9.11f)}, {.22f, .19f, 0},
               Mat(0xdc7f68, skin), Y);
        cord({b(0, 3.98f, 10.24f), b(1.36f * s, 3.98f, 9.88f), b(s * 2.19f, 4.21f, 9.19f)}, .086f,
             Mat(0x672238, ink));
        bead(b(8.95f * s, 5.46f, 1), .66f, gold);
        tube([&](float t) { return b(8.95f * s, 5.46f - 4 * t, 1 + t * .5f); }, .11f, gilt);
        orb(b.local({9 * s, 1.24f, 1.56f}), {.45f, 1.29f, .53f}, jade);
    }
    // 发际线随太阳穴后退，束发由多层发绺组成，发梢滞后。
    sheet(
        80, 28,
        [&](float u, float v) {
            float a = u * tau, t = mix(1.567f, -.31f + .81f * cosf(a), v);
            float r = cosf(t) * (1 + .027f * sinf(21 * a + t * 5));
            return b(9.63f * r * sinf(a), 11 + 12.1f * sinf(t), -.83f + 11.23f * r * cosf(a));
        },
        tress, true);
    if (kind)
        return crown(b, motion, wave);
    for (float s : {-1.f, 1.f}) {
        for (int i = 0; i < 8; i++) {
            float a = .22f + .162f * i;
            strand({b(1, 16 - i * .46f, 8.5f), b(6 * s * sinf(a), 22.4f - 5 * a, 8.8f * cosf(a) + 1.3f),
                    b(s * (6.3f + 2.27f * a), 22.3f - 5.8f * a, 2 - 2 * a), b(6.5f * s, 20.1f - 6 * a, -8.5f),
                    b(.9f * s, 20, -13)},
                   {1.1f, 2.19f, 2.55f, 2.05f, .22f}, (i % 3 == 1 ? aqua : tress).shade(i % 2 ? .88f : 1.14f),
                   b.y + b.x * s, .65f);
        }
        for (int i = 0; i < 4; i++) {
            float j = i;
            strand({b(1, 18, 8), b(s * (3 + j), 17.9f - j, 10.3f - j * .59f),
                    b(s * (6 + j * .8f), 14 - j, 8.7f - j * .88f),
                    b(s * (8.3f + j * .41f), 10.2f - j * 2, 6.3f - j * .68f),
                    b(s * (7.4f + j * .85f), 3.8f - j * 1.8f, 6 - j * 1.61f)},
                   {.42f, 2.24f, 1.88f, .92f, .02f}, i % 2 ? tress : aqua.shade(.8f), b.x, .52f);
        }

        for (int j = 0; j < 3; j++) {
            float i = j;
            strand({b(s * 4, 16, 7), b(s * (9 + i), 12, 4 + i), b(s * (10.3f + i * 1.13f), 6, 3 + i + wave),
                    b(s * (10.6f + i), -2 - i * 1.82f, 2 * wave - 3 * motion)},
                   {.21f, .29f, .17f, 0}, aqua, b.x, .8f);
        }
        // 金翎发簪。
        auto pin = b.local({s * 9.18f, 11.28f, 3.78f}).yaw(s * 1.06f);
        for (int j = 0; j < 3; j++) {
            V p = pin(s * (2.8f - j * 2), 2.96f + j * 2.22f, 1.8f);
            V tip = pin(s * (3.6f - j * 4), 4 + j * 3.3f, 3.1f);
            strand({pin.o, p, tip}, {.14f, 1.14f, 0}, gold, pin.x, .55f);
            strand({pin(0, 0, .35f), p + pin.z * .49f, tip}, {.05f, .56f, 0}, j == 1 ? jade : gilt, pin.x,
                   .32f);
        }
        stone(pin, 1.65f);
    }

    for (int j = 0; j < 6; j++) {
        float i = j;
        strand({b(2, 21, -3), b(1.4f - .56f * i, 21.88f + .22f * i, 5.7f),
                b(-3.4f - 1 * i, 17.66f + .39f * i, 9.83f - .63f * i),
                b(-6.65f - .55f * i, 12.58f + .24f * i, 8.72f - i * .66f),
                b(-8.32f - .67f * i, 8.6f + .9f * i, 5.7f - i * .3f)},
               {1.1f, 2.64f, 2.23f, 1.12f, 0}, i == 1 ? aqua : tress.shade(1.25f), b.x + b.y, .57f);
    }
    strand({b(1, 20, 5), b(1, 17, 11), b(-.9f, 14, 11.4f), b(-3, 11, 10.2f)}, {1.03f, 1.59f, 1.05f, .01f},
           tress, b.x, .54f);
    strand({b(2, 20, 5), b(3, 18, 10.7f), b(4.6f, 14, 10.45f), b(7, 10, 9.2f)}, {1.1f, 2.3f, 1.35f, .01f},
           aqua.shade(.67f), b.x, .54f);
    Basis tie = b.local({0, 19, -10}).lean(-1.07f);
    loft(tie, gold, {{-2, 4.7f, 5}, {0, 4.25f, 4.3f}, {4, 4.8f, 4.8f}});
    for (float j : {-2.f, 3.f, 4.f})
        hoop(tie.local({0, j, 0}), 4.66f, 4.68f, .45f, gilt);
    for (int i = 0; i < 16; i++) {
        float a = tau * i / 16, x = sin(a), z = cos(a);
        float l = 38 + 8 * z + 5 * sinf(5 * a);
        V p = tie(2 * x, 4, 2 * z);
        float flow = motion * 16;
        strand(
            {p, b(x * 4, 25 + z * 4, -20),
             b(x * 5 + 4 + spin * 12, 21 + z * 5 + wave * 2 + motion * 8, -28 - flow * .2f),
             b(x * 4 + 9 + spin * 24, 10 + z * 5 + flow * .96f + wave * 3, -34 - flow * .63f),
             b(12 + x * 6 + wave * 5 + 4 * z + spin * 29, 19 - l + flow * 1.45f, -31 + z * 6 - flow),
             b(5 + x * 7 + wave * 8 + 6 * z + spin * 36, 8 - l + flow * 2.11f, -39 + z * 7 - flow * 1.36f)},
            {1.51f, 2.5f, 2.67f, 1.88f, 1.13f, 0}, (i % 4 == 0 ? aqua : tress).shade(1 + .27f * x), b.x, .72f,
            26);
    }
}
// 交领、织带和两层收腰护甲。
void Model::jacket(Basis b) {
    if (kind)
        return tunic(b);
    vector<Ring> chest = {{-5, 13, 10},       {2, 17, 12},  {11, 14.8f, 10.3f}, {20, 14, 10}, {30, 16.1f, 11},
                          {40, 19.4f, 13, 1}, {47, 21, 12}, {51, 20, 10},       {55, 10, 7},  {56, 5, 4}};
    loft(b, navy, chest, 10, .026f);
    loft(b.local({0, 0, 0}), flesh, {{47, 8, 8}, {54, 6.1f, 6}, {60, 5.14f, 5.3f}, {66, 6, 6}});
    auto surface = [&](float a, float v, float lift) {
        auto r = spline(chest, v);
        return b((lift + r.w) * sinf(a), r.y, r.z + (lift + r.d) * cosf(a));
    };
    for (float s : {-1.f, 1.f}) {
        // 由背后翻到胸前的广袖外褂。
        auto coat = [&](float u, float v) {
            float edge = .05f + .93f * powf(abs(v - .51f) * 1.65f, 1.38f);
            float a = mix(edge, pi + .015f, u);
            float fold = .66f * sinf(a * 9 + v * 4 + s) * sinf(pi * v);
            return surface(s * a, mix(.142f, .911f, v), 1.12f + fold);
        };
        sheet(42, 24, coat,
              [=](float, float v) { return Mat(mix(blue.c, sea.c, .29f + .68f * v * v), fabric); });
        tube([&](float t) { return coat(.033f, t); }, .55f, gilt, 24);
        tube([&](float t) { return coat(.07f, t); }, .22f, white, 24);
        auto collar = [&](float t) {
            return spline(vector<V>{b(5 * s, 54, -6), b(s * 9, 56, 1), b(9 * s, 52, 10.1f), b(s * 6, 45, 15),
                                    b(-4 * s, 34, 14.43f + s * .84f), b(-s * 13.51f, 28, 5 + s * .84f)},
                          t);
        };
        sweep(collar, [](float t) { return 2.81f + .64f * t; }, white, .36f, b.x * s, 24);
        cord({b(s * 6, 55, 6), b(6 * s, 50, 13.18f), b(s * 4, 45, 16.17f), b(-6 * s, 34, 15.57f + s * .84f),
              b(-s * 12, 27, 6.51f + s * .84f)},
             .7f, navy);
        // 腹甲各层以弧形下缘叠合。
        for (int j = 0; j < 3; j++) {
            auto band = [&](float u, float v) {
                float a = u * pi;
                float y = 11 + j * 2.83f + 3.76f * v + 3 * sinf(a) + 1.88f * sinf(3 * a);
                float w = 15.79f + .18f * (y - 14) - .53f * v;
                return b(w * s * sinf(a), y, (12.57f + .135f * (y - 14) - .47f * v) * cosf(a));
            };
            sheet(28, 4, band, j == 2 ? plate : black);
            tube([&](float t) { return band(t, 0); }, .22f, bronze, 32);
        }
        // 背中绣纹。
        for (int j = 0; j < 3; j++) {
            auto feather = [&](float t) {
                return surface(s * (pi - .12f - t * (.49f + .22f * j)), .45f + .074f * j + .13f * t, 2.f);
            };
            sweep(
                feather, [](float t) { return .04f + 1.16f * sinf(pi * t); }, j == 2 ? gold : sea, .5f, Y,
                18);
        }
    }
    for (int j = 0; j < 5; j++) {
        auto silk = [&](float u, float v) {
            float a = u * tau;
            float w = 1.5f + 1.08f * sinf(v * pi) + .94f * sinf(a * 2 + .51f * j);
            return b((15.17f + w) * sinf(a), 17 + j * 2.62f + v * 4 + 4.85f * sinf(a + j * .53f),
                     (13 + w) * cosf(a));
        };
        sheet(50, 6, silk, j == 4 ? blue : Mat(0x145978, velvet));
        if (j == 4)
            tube([&](float t) { return silk(t, .82f); }, .51f, gilt, 50);
    }
    loft(b, navy, {{50, 9, 8}, {54, 8, 8}, {58.6f, 7.3f, 7.4f}});
    hoop(b.local({0, 58.6f, 0}), 7.26f, 7.3f, .46f, gilt);
    for (float s : {-1.f, 1.f}) {
        strand({b(0, 39, 16), b(s * 5, 42, 16.1f), b(s * 14, 46, 13.35f), b(s * 19, 50, 9)},
               {1, 2.11f, 1.42f, 0}, gold, Y, .37f);
        cord({b(0, 41, 16.37f), b(s * 5, 44, 16.38f), b(s * 14, 47.57f, 13.6f), b(s * 19, 50, 9)}, .34f,
             gilt);
    }
    for (float s : {-1.f, 1.f}) {
        cord({b(0, 35, 16.08f), b(2.91f * s, 39, 17.18f), b(0, 46, 17)}, .52f, gilt);
    }
    stone(b.local({0, 40.3f, 16.13f}), 3.07f);
    stone(b.local({0, 44, -13.6f}).yaw(pi), 4.8f);
}
// 肩甲各层沿上臂逐渐缩小，保留一侧白色护肩，另一侧为鎏金翎甲。
void Model::armor(Basis b, float s) {
    if (kind)
        return pauldron(b, s);
    for (int j = 0; j < 3; j++) {
        auto shell = [&](float u, float v) {
            float a = mix(-2.53f, 2.53f, u), t = .01f + 1.32f * v;
            float w = 9.81f - j * .56f + 1.89f * powf(v, 4);
            return b(s * (1 + cosf(a) * w * sinf(t)), 9.81f * cosf(t) - 4.42f * j + 2.31f * cosf(a * 2) * v,
                     sinf(a) * (12.19f - .85f * j) * sinf(t));
        };
        sheet(34, 12, shell, j == 0 ? (s > 0 ? steel : Mat(0x32acbc, metal)) : j == 1 ? navy : plate);
        tube([&](float t) { return shell(t, 1); }, j == 0 ? .93f : .52f, j == 0 ? gilt : gold, 32);
        if (!j) {
            tube([&](float t) { return shell(t, .88f); }, .28f, white, 32);
            stone(b.local({s * 4.18f, 1, 11.42f}).yaw(s * .39f), 2.46f);
        }
    }
    for (int j = 0; j < (s > 0 ? 2 : 3); j++) {
        float d = j * 4 - 5;
        vector<V> p = {b(s * 4, 2, 11), b(s * 8, 7, 7 + d * .5f), b(s * 12, 9, d),
                       b((18 - j) * s, 13 - j * 2, d - 11)};
        strand(p, {1, 2.8f, 2.21f, .03f}, gold, b.z, .41f);
        for (V &a : p)
            a = a + b.y * .72f;
        strand(p, {.18f, 1.89f, 1.24f, .01f}, j == 1 ? sea : gilt, b.z, .36f);
    }
}
void Model::sash(Basis b, float wave, float motion, float spin) {
    if (kind)
        return mantle(b, wave, motion, spin);
    // 后摆分片随风外扬，边缘嵌两道滚边，衣里保持深色。
    for (float s : {-1.f, 1.f})
        for (int j = 0; j < 2; j++) {
            float len = j == 0 ? 69 + 6 * s : 46 - 5 * s;
            auto drape = [&](float u, float v) {
                float a = (j == 0 ? 1.41f : .86f) + u * (j == 0 ? 1.81f : .93f) + .19f * v;
                float g = sinf(11 * a + 2 * v * s + wave) * (.4f + v * 1.8f);
                float air = motion * .79f + .22f * abs(spin);
                float r = 17.36f + 2 * j + 18 * v + g - 7 * v * v;
                float x = r * s * sinf(a) + v * v * (6 * wave + spin * 32 + 4);
                float y =
                    9 - len * v +
                    (11 * cosf(a * 1.38f + .7f) + 6 * wave * s + 11 * sinf(3.4f * u) + air * 36) * v * v;
                float z = (13 + 11 * v + g) * cosf(a) - (11 + air * 43) * v * v - 8 * v;
                return b(x, y, z);
            };
            sheet(44, 26, drape, [&](float u, float v) {
                V c = j ? mix(blue.c, sea.c, v) : mix(navy.c, blue.c, v);
                float stitch = .06f * sinf(58 * u + v * 5);
                return Mat(c * (.95f + stitch), fabric);
            });
            for (float u : {0.f, .067f, .98f})
                tube([&](float v) { return drape(u, v); }, u == 0 ? .57f : .23f, u == 0 ? gilt : sea, 26);
            for (float v : {1.f, .945f, .923f})
                tube([&](float u) { return drape(u, v); }, v == 1 ? .61f : .27f, v == 1 ? gilt : white, 40);
            for (int k = 0; k < 3; k++) {
                tube(
                    [&](float t) {
                        float a = t * pi * 1.79f;
                        return drape(.195f + .294f * k + .115f * t * cosf(a), .845f + .065f * t * sinf(a));
                    },
                    .33f, j ? gilt : sea, 22);
            }
        }
    split = tris.size();
    // 腰封、佩玉、流苏与非对称飘带。
    loft(b, black, {{4, 18, 13}, {6, 18.6f, 13.6f}, {14, 17.6f, 13.9f}, {16, 17.2f, 13}});
    for (int j : {0, 1, 2}) {
        tube(
            [&](float t) {
                float a = t * tau;
                return b(18.35f * sinf(a), 6 + j * 4 - 1.82f * sinf(a), 14.28f * cosf(a));
            },
            j == 1 ? 1.37f : .45f, j == 1 ? Mat(0xbf4630, fabric) : gilt, 40);
    }
    for (int i = -1; i <= 1; i++) {
        Basis tab = b.yaw(.43f * i).local({0, 9 - i * .55f, 15.27f});
        orb(tab, {4.16f, 4.77f, 1.3f}, gold);
        orb(tab.local({0, 0, .94f}), {3.56f, 4.1f, 1.3f}, plate);
        if (i == 0)
            stone(tab.local({0, 0, 2.2f}), 3.8f);
        else
            bead(tab(0, 0, 2.15f), 1.19f, gilt);
    }
    for (int i = 0; i < 2; i++) {
        float s = i ? 1 : -1;
        auto ribbon = [&](float u, float v) {
            float x = s * (17 + v * 17) + 16 * v * v * wave + spin * 24 * v;
            float y = 9 - v * (53 + 11 * s) + 37 * v * v * motion + 9 * v * sinf(6 * v + 2 * wave + s);
            float z = -4 - 59 * v * v * (.42f + motion);
            float w = (u - .5f) * (8 - 3 * v);
            return b(x + w * cosf(v * 5), y + w * sinf(v * 5), z + w);
        };
        sheet(6, 38, ribbon, i ? white : sea);
        tube([&](float t) { return ribbon(.04f, t); }, .36f, gold, 40);
    }
    // 腰间的缀珠与前襟。
    for (int j = 0; j < 2; j++) {
        auto panel = [&](float u, float v) {
            float a = 1 - u * 1.88f;
            float d = sinf(u * 14 + v * 2 + wave);
            float r = 18 + v * 9;
            return b(sinf(a) * r + v * (wave * 5 - 9 + spin * 11),
                     5 - v * (j ? 35 : 44) + v * (8 * cosf(a * 3) + 11 * u + 12 * motion),
                     13.1f * cosf(a) + 2.4f + v * (d * 1.9f + 4 + motion * 14) + j * 1.98f);
        };
        sheet(34, 22, panel, [&](float, float v) {
            return Mat(mix(j ? blue.c : navy.c, j ? sea.c : blue.c, v * v), fabric);
        });
        for (float t : {0.f, 1.f})
            tube([&](float v) { return panel(t, v); }, .42f, gold);
        for (float t : {.93f, 1.f})
            tube([&](float v) { return panel(v, t); }, .46f, t == 1 ? gilt : sea, 34);
        if (j)
            for (float a : {-1.f, 1.f}) {
                sweep(
                    [&](float t) {
                        return panel(.49f + a * (.11f * sinf(t * 3.1f) + t * t * .24f), .84f - .69f * t) +
                               b.z * .25f;
                    },
                    [](float t) { return .08f + .86f * sinf(t * pi); }, gilt, .58f, b.x);
            }
    }
    for (int j = 0; j < 22; j++) {
        float t = j / 21.f;
        bead(b(-18.6f + 11 * t, 7 - 10.6f * sinf(pi * t), 9.5f + 12 * t), j % 3 ? .42f : .65f, gilt);
    }
    V charm = b(16, -9, 14);
    cord({b(0, 9, 16), b(7, 4, 17), b(16, 5, 14), charm}, .35f, gold, 18);
    stone(b.local({16, -9, 14}), 2.33f);
    for (int i = 0; i < 4; i++)
        strand({charm, charm + V{0, -4, 0}, charm + V{float(i) + 3 * wave, -15, 1 - 9 * motion}},
               {.16f, .69f, .21f}, sea);
}
// 一体裤腿、分片护胫、靴帮与鞋底。脚踝绕前掌抬起。
void Model::leg(Basis hip, float s, V foot, float pitch, float turn) {
    Basis shoe = Basis{foot}.yaw(turn).lean(pitch);
    V ankle = shoe(0, 8, -3);
    V top = hip(s * 8.37f, 0, 0);
    V knee = joint(top, ankle, shoe.z + s * X * .24f, 44.6f, 44);
    Basis thigh = axis(knee, top, shoe.z), shin = axis(ankle, knee, shoe.z);
    float l = norm(top - knee);
    loft(thigh, navy,
         {{-3, 5, 5},
          {0, 6.6f, 7},
          {4, 8.1f, 7.9f},
          {7, 7.6f, 7.3f},
          {11, 8.7f, 9.2f},
          {19, 9.2f, 9.78f},
          {l - 9, 9.91f, 11.2f},
          {l - 4, 9.7f, 11.48f},
          {l + 5, 7.2f, 9},
          {l + 8, 1, 1}},
         7, .084f);
    for (int j = 0; j < 2; j++) {
        auto strap = thigh.local({0, 10 + j * 4.f, 0}).roll(-s * .22f);
        loft(strap, black, {{0, 9.12f, 9.83f}, {2.8f, 9.58f, 10}});
        hoop(strap, 9.16f, 9.82f, .38f, gold);
    }
    loft(shin, black,
         {{-3, 4.45f, 5.9f},
          {4, 4.82f, 6.45f},
          {9, 4.5f, 5},
          {18, 5.8f, 6.4f, -1},
          {27, 7.4f, 7.86f, -1},
          {36, 6.78f, 6.74f},
          {43, 6.51f, 6.98f},
          {46, 5, 5}});
    auto guard = [&](float u, float v) {
        float a = u * 3.34f - 1.67f;
        float w = 4.78f + 3.09f * sinf(v * 2);
        return shin(w * sinf(a), 3 + 33 * v + 3 * cosf(a), w * cosf(a) + 1.08f * expf(-7 * abs(a)));
    };
    sheet(24, 24, guard, plate);
    for (float t : {0.f, .5f, 1.f})
        tube([&](float v) { return guard(t, v); }, .4f, t == .5f ? steel : gold);
    for (float t : {.04f, .84f, 1.f})
        tube([&](float u) { return guard(u, t); }, .55f, gilt);
    for (float k : {-1.f, 1.f}) {
        sweep(
            [&](float t) {
                return guard(.5f + k * (.38f * t + .08f * sinf(t * pi)), .16f + .66f * t) + shin.z * .24f;
            },
            [](float t) { return .06f + .75f * sinf(t * pi); }, steel, .46f, shin.x, 20);
    }
    Basis cap = shin.local({0, norm(ankle - knee), 5});
    orb(cap, {7.41f, 8.43f, 4.12f}, plate);
    for (float k : {-1.f, 1.f})
        cord({cap(0, -7, 2), cap(5 * k, -2, 3.5f), cap(7 * k, 6, 1)}, .68f, gold);
    stone(cap.local({0, .7f, 4}), 1.9f);
    // 护胫各有不同的外轮廓，重甲压膝、弓手羽翼、术师纱靴、医师叶片、夜枭绑腿。
    if (kind == 2) {
        loft(shin, plate, {{3, 6, 8}, {12, 8, 9}, {30, 10, 10}, {42, 10, 11}});
        for (float y : {13.f, 27.f, 38.f})
            hoop(shin.local({0, y, 0}), 10, 11, 1, gold);
        orb(cap, {10, 10, 7}, gold);
        stone(cap.local({0, 0, 7}), 4);
    } else if (kind == 3) {
        loft(shin, white, {{1, 6, 8}, {11, 7, 8}, {23, 9, 9}, {33, 10, 10}}, 7, .06f);
        for (float y : {4.f, 31.f})
            hoop(shin.local({0, y, 0}), y < 8 ? 6 : 10, y < 8 ? 8 : 10, .7f, gilt);
    } else if (kind == 1 || kind == 4) {
        for (int i = 0; i < 3; i++)
            strand({shin(s * 6, 17, 1), shin(s * (9 + i), 25, 5 - i * 3),
                    shin(s * (12 + i * 2), 34 - i * 4, -i * 4)},
                   {1, kind == 1 ? 2.f : 4.f, .1f}, i % 2 ? blue : sea, shin.z, .54f);
    } else if (kind == 5) {
        for (int i = 0; i < 5; i++) {
            auto strap = shin.local({0, 12.f + 4 * i, 0}).roll((i % 2 ? .37f : -.37f) * s);
            hoop(strap, 7, 8, 1.45f, i == 3 ? sea : navy);
        }
    }
    loft(shoe, black,
         {{.25f, 5, 12, 4},
          {1.4f, 5.72f, 13, 4},
          {4.06f, 5.82f, 13.5f, 4.42f},
          {6.2f, 5.4f, 12.2f, 3.8f},
          {8.5f, 5, 8, 0},
          {12, 4.72f, 6, -3},
          {15, 4.78f, 5, -3}});
    loft(shoe, Mat(0x453542, velvet), {{0, 5.9f, 13.34f, 4}, {2, 6.1f, 13.65f, 4}});
    hoop(shoe.local({0, 2.12f, 4}), 6.1f, 13.65f, .34f, gold);
    orb(shoe.local({0, 4.66f, 12.5f}), {5.11f, 2.58f, 5.93f}, plate);
    cord({shoe(-5, 4, 12), shoe(0, 7.03f, 9.38f), shoe(5, 4, 12)}, .53f, gilt);
}
void Model::arm(Basis body, float s, V dest, V bladeDir, V guard) {
    V shoulder = body(19.6f * s, 47, 0);
    V elbow = joint(shoulder, dest, body.vec({s * .66f, -.82f, -.83f}), 31, 32);
    Basis upper = axis(elbow, shoulder, body.z), lower = axis(dest, elbow, body.z);
    float l = norm(shoulder - elbow), r = norm(elbow - dest);
    loft(upper, blue,
         {{-4, 4, 5},
          {0, 6.52f, 7.6f},
          {4, 7.29f, 7},
          {7, 6.17f, 7.21f},
          {12, 7.41f, 7.88f},
          {l - 9, 8.4f, 8.4f},
          {l, 8.1f, 8},
          {l + 4, 6, 6}},
         6, .091f);
    loft(lower, black,
         {{2, 3, 3}, {9, 3.71f, 4.2f}, {r - 5, 5.91f, 6.39f}, {r, 6.14f, 6.46f}, {r + 3, 5, 5}});
    loft(lower, plate, {{7, 4.6f, 4.8f}, {10, 4.9f, 5.06f}, {r - 10, 6.54f, 6.91f}, {r - 4, 6.93f, 7.22f}});
    for (float y : {7.f, 9.f, r - 7, r - 4})
        hoop(lower.local({0, y, 0}), y < 12 ? 4.84f : 6.84f, y < 12 ? 5.1f : 7.24f, .58f, gilt);
    for (float k : {-1.f, 1.f})
        strand({lower(0, 8, 5.13f), lower(k * 3.9f, r - 12, 5.9f), lower(k * 5.1f, r - 4, 5.72f)},
               {.14f, 1.07f, .1f}, steel, lower.x);
    for (int i = 0; i < 3; i++) {
        tube(
            [&](float t) {
                float a = t * tau;
                return upper(7.36f * sinf(a), 6.2f + 2.11f * i + 2.3f * cosf(a + i), 7.73f * cosf(a));
            },
            i == 2 ? .45f : 1.12f, i == 2 ? gold : navy, 30);
    }
    armor(body.local({19.6f * s, 47, 0}), s);
    // 剑柄穿过蜷曲指节，指根、拇指和腕部共用同一个握点。
    if (s < 0 || kind == 5 || kind == 2) {
        Basis swordFrame = axis(dest, dest + bladeDir, guard);
        if (!kind)
            sword(swordFrame);
        V radial = unit(lower.y - bladeDir * dot(lower.y, bladeDir));
        Basis palm{dest, cross(bladeDir, radial), bladeDir, radial};
        orb(palm.local({0, 0, 2.98f}), {4.36f, 5.23f, 3.57f}, black);
        orb(lower.local({0, 4, 0}), {3.97f, 4.52f, 3.83f}, black);
        for (int i = 0; i < 4; i++) {
            float y = 3.56f - 2.25f * i;
            cord({palm(-2, y, 4), palm(-3.08f, y, .12f), palm(-1.82f, y, -2.66f), palm(1.62f, y, -2.43f)},
                 1.27f, Mat(0x422f30, velvet));
            orb(palm.local({-1.75f, y, -3.1f}), {1.17f, .86f, .69f}, steel, 10);
        }
        cord({palm(2.4f, 1, 3), palm(3.13f, 4.3f, 0), palm(.45f, 3.34f, -3.26f)}, 1.49f, black);
    } else {
        Basis hand = lower.roll(.6f);
        orb(hand.local({0, 1, 0}), {3.18f, 5.78f, 4.02f}, black);
        for (int j = 0; j < 4; j++) {
            float z = (j - 1.5f) * 1.76f;
            cord({hand(0, 0, z), hand(-.57f, -5, z), hand(-2.89f, -8.69f + .56f * abs(z), z)}, .94f,
                 Mat(0x503740, velvet), 8);
        }
        cord({hand(0, 2, 3), hand(-2, -1, 4), hand(-4, -4, 3)}, 1.24f, black);
    }
}
// 双刃长剑。按脊线、血槽、刃面、开锋分别计算受光。
void Model::sword(Basis b) {
    grip = b;
    loft(b, black, {{-18, 1.91f, 1.91f}, {-15, 1.87f, 1.87f}, {8, 1.91f, 1.91f}, {10, 2.5f, 2.5f}});
    for (int i = 0; i < 2; i++)
        tube(
            [&](float v) {
                float a = v * tau * 6 * (i ? 1 : -1);
                return b(1.94f * sinf(a), -16 + 24 * v, 1.94f * cosf(a));
            },
            .26f, i ? gold : blue, 74);
    orb(b.local({0, -18, 0}), {2.74f, 3.39f, 2.65f}, gold);
    for (int i : {-16, 6, 7})
        hoop(b.local({0, float(i), 0}), 2.13f, 2.13f, .53f, gilt);
    for (float s : {-1.f, 1.f}) {
        strand({b.o + 9 * b.y, b(s * 5, 10, 0), b(s * 10, 14, 0), b(s * 15, 15, 0)}, {2, 2.5f, 1.24f, 0},
               gold, b.y, .81f);
        strand({b.o + 9 * b.y, b(s * 6, 8, 0), b(s * 11, 6, 0)}, {1.5f, 1.6f, 0}, gilt, b.y, .78f);
        stone(b.local({0, 10, s * 2}).yaw(s < 0 ? pi : 0), 3.13f);
        for (float k : {-1.f, 1.f}) {
            auto facet = [&](float u, float v) {
                float w = 1 - .22f * v - .78f * powf(v, 16);
                return b(k * 4.64f * u * w, 10 + 96 * v, s * (1.69f - 1.53f * u) * w);
            };
            sheet(1, 40, [&](float u, float v) { return facet(u * .19f, v); }, Mat(0x149dc4, blade));
            sheet(
                3, 40, [&](float u, float v) { return facet(.19f + u * .61f, v); },
                Mat(s * k < 0 ? 0x56eeff : 0xb4fff7, blade));
            sheet(1, 40, [&](float u, float v) { return facet(.8f + .2f * u, v); }, Mat(0xfafffb, blade));
            tube([&](float v) { return facet(.91f, v); }, .29f, white, 36);
            strand({facet(.9f, 0), facet(.88f, .08f), facet(.19f, .155f), facet(0, .25f)},
                   {1.3f, 1.12f, .77f, .01f}, gold, b.x, .64f);
        }
    }
}
