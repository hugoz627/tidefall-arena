// 动作在离线阶段解算。根、腰、肩、头分开转动，手腕和落脚点为约束。
void Model::pose(string action, float t) {
    float breath = action == "idle" ? sinf(t * tau) : 0;
    float wave = action == "idle" ? sinf(t * tau - .32f) : 0, flow = 0, spin = 0, turn = 0;
    V root{1, 89, 0};
    float waist = -.14f, twist = -.39f + .045f * breath, lean = .06f + .019f * breath, bank = .044f, look = 0;
    V hand{-40, 87 + .94f * breath, 20}, other{26, 98 + 1.4f * breath, 32};
    V dir = unit({-.64f, -.52f + .042f * breath, .578f});
    V lead{-18, 0, 17}, trail{18, 0, -17};
    float toe = 0, heel = 0;
    if (action == "run" || action == "walk") {
        bool run = action == "run";
        float a = t * tau, stride = cosf(a - .18f), pulse = cosf(a * 2 - 2.16f);
        wave = sinf(a - .23f);
        flow = run ? .91f + .08f * pulse : .31f + .07f * pulse;
        spin = .16f * sinf(a - .6f);
        waist = (run ? .29f : .21f) * stride;
        twist = -waist * 1.29f;
        lean = run ? .31f + .041f * pulse : .13f + .016f * pulse;
        bank = .078f * wave;
        root = {-3 * wave, (run ? 85.f : 90.f) - (run ? 4.7f : 2.4f) * pulse, 0};
        // 支撑相按实际位移等速倒移，离地后先屈膝收脚，再向前伸小腿。
        for (float s : {-1.f, 1.f}) {
            float u = fmodf(t + (s > 0 ? .5f : 0), 1);
            float plant = run ? .36f : .5f;
            float z = 42 - 84 * u / plant, h = 0, p = 0;
            if (u > plant) {
                float v = (u - plant) / (1 - plant);
                z = spline(vector<float>{-42, -53, -43, -13, 18, 43, 47, 42}, v);
                h = spline(vector<float>{0, 13, 24, 18, 13, 8, 4, 0}, v) * (run ? 1.f : .39f);
                p = spline(vector<float>{.48f, .84f, 1.04f, .82f, .36f, .06f, -.16f, -.12f}, v) *
                    (run ? 1 : .62f);
            } else
                p = (.48f * ease(.66f, 1, u / plant) - .12f * ease(.23f, 0, u / plant)) * (run ? 1 : .62f);
            h += sinf(p) * (p > 0 ? 17.3f : -9);
            (s < 0 ? lead : trail) = V{s * 9.6f, h, z};
            (s < 0 ? toe : heel) = p;
        }
        hand = run ? V{-41, 93 - 9 * stride, 9 - 31 * stride} : V{-35, 91 - 4 * stride, 12 - 20 * stride};
        other = run ? V{22 - 14 * stride, 110 + 18 * stride, 24 + 31 * stride}
                    : V{28 - 6 * stride, 94 + 8 * stride, 18 + 22 * stride};
        dir = unit(
            {-.5f - .11f * stride, run ? -.34f + .16f * stride : -.48f + .1f * stride, run ? -.86f : -.54f});
    }
    V offDir = Y;
    if (kind) {
        role(action, t, root, hand, other, dir, offDir, lead, trail, waist, twist, lean, bank, turn, look,
             flow, wave);
    } else {
        if (action == "cut" || action == "strideCut") {
            // 第四个逻辑步为近战命中。先向剑侧转胯提肘，腕部滞后，过中线后减速。
            float f = t * 11;
            auto curve = [&](vector<float> v) { return spline(v, t); };
            float wind = curve({.06f, .58f, 1, .84f, 0, 0, 0, 0, 0, 0, 0, 0});
            float hit = curve({0, 0, 0, .46f, 1, .99f, .9f, .72f, .52f, .28f, .08f, 0});
            float follow = curve({0, 0, 0, 0, .34f, .91f, 1, .79f, .56f, .26f, .04f, 0});
            root = root + V{3 * wind - 7 * hit, -6 * wind - 11 * hit, -7 * wind + 10 * hit};
            twist += -.65f * wind + hit * .96f + .38f * follow;
            waist += -.18f * wind + .34f * hit;
            lean += .24f * hit;
            bank -= .13f * wind + .19f * hit;
            float azimuth =
                curve({-.99f, -1.75f, -2.37f, -1.71f, 0.f, .94f, 1.22f, 1.02f, .62f, .02f, -.52f, -.84f});
            float altitude =
                curve({-.43f, .25f, .67f, .63f, .06f, -.23f, -.33f, -.41f, -.49f, -.54f, -.56f, -.54f});
            dir = {cosf(altitude) * sinf(azimuth), sinf(altitude), cosf(altitude) * cosf(azimuth)};
            hand = spline(vector<V>{{-41, 89, 18},
                                    {-54, 120, 7},
                                    {-49, 151, -5},
                                    {-36, 146, 35},
                                    {-6, 111, 74},
                                    {32, 92, 66},
                                    {43, 99, 56},
                                    {35, 97, 56},
                                    {16, 94, 57},
                                    {-9, 90, 54},
                                    {-30, 86, 39},
                                    {-40, 87, 20}},
                          t);
            other = other + V{-16 * wind + 16 * follow, 22 * wind + 12 * hit, 7 * wind - 54 * hit};
            spin = -.44f * hit + .31f * wind;
            wave = sinf(f * .52f);
            flow = hit * .48f;
            // 走砍从拖剑起势，回到身侧再压腕向后，剑尖经外侧绕开腰间飘带。
            if (action == "strideCut") {
                float jog = 1 - ease(0, 2, f) + ease(8, 11, f);
                float out = ease(7, 10, f);
                lean += .17f * jog;
                hand = mix(hand, {-43, 93, 10}, jog);
                dir = unit(mix(dir, {-.54f, -.31f, -.84f}, jog) - X * (out * (1 - jog) * .96f + wind * .4f));
                flow += jog * .86f;
            }
        }
        if (action == "dash") {
            // 掠潮在按下时已完成位移与伤害，第一帧即探身送剑。
            float thrust = 1 - ease(.03f, .75f, t), load = 1 - ease(.25f, 1, t);
            root = root + V{-5 * load, -21 * load, 10 * load};
            trail.z -= 38 * load;
            lead.z += 20 * load;
            heel = .66f * load;
            trail.y = 17 * sinf(heel);
            twist += .75f * thrust;
            lean += .61f * load;
            hand = mix(hand, V{-19, 91, 90}, thrust) + V{-22, 21, 0} * sinf(pi * t);
            other = other + V{22 * load, 5 * load, -49 * load};
            dir = unit(mix(dir, V{-.07f, -.04f, 1}, thrust) + V{-.34f, .32f, 0} * sinf(pi * t));
            flow = load;
            wave = sinf(t * pi);
            spin = -.34f * load;
        }
        if (action == "spin") {
            float sweep = ease(-.16f, .92f, t), load = 1 - ease(.59f, 1, t);
            turn = tau * sweep;
            spin = -.96f * load;
            flow = .84f * load;
            wave = cosf(t * tau);
            lean += .19f * load;
            twist += .67f * load;
            bank -= .21f * load;
            waist += .5f * load;
            root.y -= load * (13 + 5 * sinf(t * tau));
            hand = mix(hand, {-67, 103 - 29 * sinf(pi * t), 34}, load);
            other = mix(other, {57, 121, -31}, load);
            dir = unit(mix(dir, {-.89f, .13f - .25f * sinf(pi * t), .46f}, load));
            // 脚掌绕轴交替点地，髋部先行。
            trail = trail + V{0, 19 * sinf(sweep * pi), 15 * sinf(sweep * pi)};
            lead.x += 11 * sinf(sweep * pi);
        }
        if (action == "wave") {
            float up = ease(-.03f, .4f, t) * (1 - ease(.42f, .7f, t)),
                  hit = ease(.38f, .68f, t) * (1 - ease(.67f, 1, t));
            root.y += 3 * up - 17 * hit;
            twist += -.16f * up + .71f * hit;
            lean += -.16f * up + .47f * hit;
            hand = mix(mix(hand, {-34, 185, 20}, up), {-12, 91, 81}, hit);
            other = mix(mix(other, {6, 141, 33}, up), {41, 122, 1}, hit);
            dir = unit(mix(mix(dir, {-.31f, .91f, -.26f}, up), {.03f, -.51f, .93f}, hit));
            flow = .61f * hit;
            spin = -.4f * hit;
        }
        if (action == "hurt") {
            float recoil = spline(vector<float>{.27f, 1, .81f, .32f, 0}, t);
            root = root + V{2, -8, -7} * recoil;
            twist += recoil * .44f;
            bank += recoil * .17f;
            lean -= recoil * .35f;
            hand = hand + V{-11, 17, -13} * recoil;
            dir = unit(dir + V{0, .74f, -.41f} * recoil);
            other = other + V{14, 23, 0} * recoil;
            wave = .7f * recoil;
        }
    }
    Basis base = Basis{}.yaw(turn);
    Basis hip = base.local(root).yaw(waist);
    Basis body = base.local(root).yaw(twist).lean(lean).roll(bank);
    leg(hip, -1, base(lead), toe, turn - .16f);
    leg(hip, 1, base(trail), heel, turn + .27f);
    legsEnd = tris.size();
    pivot = hip.o;
    planted = t < .5f ? lead : trail;
    sash(hip, wave, flow, spin);
    clothEnd = tris.size();
    jacket(body);
    Basis neck = base.yaw(look + .14f * twist).lean(-.086f + .47f * lean).roll(.52f * bank);
    neck.o = body(0, 61 + .81f * breath, 2);
    head(neck, flow, wave, spin);
    focus = neck(0, 10, 3);
    // 限制肩到手的距离，避免跨步和大挥臂时伸长前臂。
    auto reach = [&](float s, V target) {
        V o = body(19.6f * s, 47, 0), d = base(target) - o;
        return o + unit(d) * min(norm(d), 62.83f);
    };
    V left = reach(-1, hand), right = reach(1, other);
    arm(body, -1, left, base(dir), base({1, .16f, 1}));
    arm(body, 1, right, base(offDir), Z);
    if (!kind)
        return;
    weapon(base, left, right, base(dir), base(offDir));
    // 身材标定在同一厘米尺度下完成。重甲宽肩、术师修长、医师轻巧、刺客低伏。
    constexpr V shape[] = {
        {1, 1, 1},           {.95f, 1.02f, .95f}, {1.37f, 1.11f, 1.22f}, {.91f, 1.055f, .92f},
        {.94f, .938f, .94f}, {1.035f, .99f, .96f}};
    V size = shape[kind];
    for (auto &tri : tris)
        for (auto v : {&tri.a, &tri.b, &tri.c}) {
            v->p = v->p * size;
            v->n = unit({v->n.x / size.x, v->n.y / size.y, v->n.z / size.z});
        }
    pivot = pivot * size;
    focus = focus * size;
    planted = planted * size;
}
