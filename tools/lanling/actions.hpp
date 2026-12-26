// 多向职业动作。保留位移步相，单独编排重心、躯干、两手和武器方向。
// cut 的第 4 张（从零计）是释放帧，远程三步前摇从第 1 张起播。
void Model::role(string action, float t, V &root, V &hand, V &other, V &dir, V &offDir, V &lead, V &trail,
                 float &waist, float &twist, float &lean, float &bank, float &turn, float &look, float &flow,
                 float &wave) {
    bool gait = action == "walk" || action == "run", run = action == "run";
    bool cut = action == "cut", q = action == "dash", e = action == "spin", r = action == "wave";
    float breath = action == "idle" ? sinf(tau * t) : 0, stride = gait ? cosf(t * tau - .18f) : 0;
    float push = 1 - ease(.22f, 1, t), raise = sinf(pi * t), f = t * 11;
    float draw = cut ? ease(0, 2.82f, f) * (1 - ease(3, 4, f)) : 0;
    float hit = cut ? ease(2.5f, 4, f) * (1 - ease(5.1f, 11, f)) : 0;
    float recoil = action == "hurt" ? spline(vector<float>{.27f, 1, .81f, .32f, 0}, t) : 0;
    float rush = gait ? (run ? 1 : .48f) : 0;
    float spell = (q || e || r) ? push : 0;
    pulse = spell + hit + .12f * wave;
    drawString = 0;
    flow += .55f * spell + .42f * hit;
    if (kind == 1) {
        // 炽羽先展弓、再拉弦。流火平射，逆焰后仰，陨星雨向天发射。
        twist = .36f + .11f * stride + .66f * (draw + hit + spell);
        hand = {-44, 94 + breath + 6 * stride, 28 - 17 * stride};
        other = {28, 104 + 3 * breath - 8 * stride, 18 + 23 * stride};
        dir = unit({-.39f, .94f, .13f + stride * .11f});
        float aim = draw + hit + spell;
        V release = r ? V{-11, 184, 52} : V{-8, 132, 78};
        hand = mix(hand, release, aim);
        other = mix(other, {21, 141, 5}, aim);
        other = other + V{12, 3, -30} * (hit + spell);
        dir = unit(mix(dir, r ? V{-.4f, .6f, -.8f} : q ? V{-.93f, .38f, .03f} : V{-.1f, 1, 0}, aim));
        drawString = draw;
        lean += .12f * hit - (e ? .5f : r ? .2f : 0) * spell;
        bank += .17f * draw;
        if (e)
            root.y += 12 * raise;
        if (r)
            look -= .23f * spell;
    } else if (kind == 2) {
        // 礁魁扛盾缩步，普攻高举锚锤再砸落，举盾护队，沉渊双臂下压。
        root.y -= gait ? 3 : 6;
        lean += .12f;
        twist = .12f + .13f * stride - .7f * draw + .69f * hit;
        hand = {-45, 89 + 3 * breath - 6 * stride, 10 - 16 * stride};
        other = {35, 99 + breath + 3 * stride, 32 + 7 * stride};
        dir = unit({-.85f, .64f, .33f});
        if (!gait) {
            lead.x -= 6;
            trail.x += 6;
        }
        float crush = hit + (r ? ease(.18f, .52f, t) * push : 0);
        float up = draw + (r ? 1 - ease(.1f, .45f, t) : 0);
        hand = mix(mix(hand, {-44, 159, 1}, up), {-12, 96, 70}, crush);
        dir = unit(mix(mix(dir, {-.16f, 1, -.4f}, up), {-.2f, -.61f, 1}, crush));
        other = mix(other, q ? V{5, 101, 68} : V{18, 149, 42}, (q || e) ? spell : 0);
        root.y -= 15 * crush + 8 * (q ? spell : 0);
        lean += .48f * crush + .37f * (q ? spell : 0);
        offDir = unit({1, .15f, -.25f});
    } else if (kind == 3) {
        // 弥星以悬仪引导星弹，另一只手画圈。闪烁收身旋转，天轮双手托起。
        twist = -.21f - .36f * draw + .73f * hit + .13f * stride;
        lean -= .11f + .08f * rush;
        hand = {-49, 103 + 3 * breath + 5 * stride, 18 + 10 * stride};
        other = {34, 119 + 2 * breath - 9 * stride, 24 - 21 * stride};
        dir = unit({-.22f, 1, -.12f + .14f * stride});
        float point = hit + (q ? spell : 0);
        hand = mix(mix(hand, {-62, 139, 4}, draw), {-11, 123, 72}, point);
        dir = unit(mix(dir, {-.13f, .24f, 1}, point));
        other = mix(other, {44, 151, 19}, draw + point);
        if (e) {
            turn = tau * ease(0, 1, t);
            hand = mix(hand, {-22, 114, 28}, spell);
            other = mix(other, {5, 136, 24}, spell);
        }
        if (r) {
            hand = mix(hand, {-40, 167, 18}, spell);
            other = mix(other, {36, 182, 14}, spell);
            root.y += 6 * raise;
        }
        bank -= .21f * point;
    } else if (kind == 4) {
        // 森铃斜提藤杖，以杖尖点射。新芽回收至胸前摇铃，繁生展开双臂。
        twist = -.27f + .13f * stride + .91f * hit;
        hand = {-42, 94 + breath * 2 + 4 * stride, 25 + 11 * stride};
        other = {26, 105 + breath * 3 - 9 * stride, 22 - 21 * stride};
        dir = unit({-.29f, 1, -.1f - .19f * rush});
        float thrust = hit + (q ? spell : 0);
        hand = mix(mix(hand, {-47, 127, 10}, draw), {-22, 112, 46}, thrust);
        dir = unit(mix(dir, {-.71f, .46f, 1}, thrust));
        other = mix(other, {6, 130, 72}, thrust);
        lean += .24f * thrust;
        if (e) {
            hand = mix(hand, {-13, 111, 37}, spell);
            dir = unit({.38f * sinf(tau * t * 2), 1, .16f});
            other = mix(other, {2, 137, 23}, spell);
        }
        if (r) {
            hand = mix(hand, {-61, 128, 24}, spell);
            dir = unit(mix(dir, {-.54f, .75f, .34f}, spell));
            other = mix(other, {59, 156, 20}, spell);
            root.y -= 11 * raise;
        }
    } else {
        // 夜枭猫步低伏，交替刺击。影袭双腕外翻，终夜交叉收割。
        lean += .31f + .14f * rush;
        root.y -= 10 - 3 * rush;
        twist = -.31f - .71f * draw + .96f * hit - .27f * stride;
        hand = {-41, 81 + breath - 7 * stride, 33 - 31 * stride};
        other = {43, 103 + 2 * breath + 7 * stride, 8 + 29 * stride};
        dir = unit({-.58f, -.29f, .84f - 1.4f * rush});
        offDir = unit({.68f, .16f, -.81f});
        float stab = hit + ((q || r) ? spell : 0);
        hand = mix(mix(hand, {-54, 139, 17}, draw), {r ? 19.f : -10.f, 111, 74}, stab);
        other = mix(other, {r ? -18.f : 31.f, 96, 62}, stab);
        dir = unit(mix(dir, {.36f, .01f, 1}, stab));
        offDir = unit(mix(offDir, {-.48f, .02f, 1}, stab));
        if (e) {
            hand = mix(hand, {-61, 114, 47}, spell);
            other = mix(other, {62, 116, 46}, spell);
            dir = unit(mix(dir, {-1, .24f, .34f}, spell));
            offDir = unit(mix(offDir, {1, .18f, .28f}, spell));
        }
        if (q || r) {
            root.y -= 13 * spell;
            lead.z += 19 * spell;
            trail.z -= 27 * spell;
            bank += .28f * spell;
        }
        if (r)
            turn = tau * ease(0, .96f, t);
    }
    // 受击分别由盾肩、持杖手或腰部吸收，保留各自武器握点。
    float bend = kind == 2 ? .45f : kind == 5 ? 1.28f : 1.f;
    root = root + V{3, -9, -6} * (recoil * bend);
    lean -= recoil * bend * .4f;
    bank += recoil * (kind % 2 ? .23f : -.18f);
    waist += .31f * hit - .17f * draw;
    hand = hand + V{-4, 17, -9} * recoil;
    other = other + V{11, 19, kind == 2 ? 15.f : -14.f} * recoil;
    wave += .51f * recoil;
}
