import * as PIXI from 'pixi.js';

const CONFIG = {
    width: window.innerWidth,
    height: window.innerHeight,
    laneCount: 4,
    noteSpeed: 2000,
    judgementLineY: 0.8,

    // 透视参数 (模拟 3D 摄像机)
    vanishPointY: 0.15, // 消失点略微下移，更符合PJSK视角
    nearScale: 1.0,
    farScale: 0.05, // 极远点几乎为0

    // 视觉尺寸
    laneWidthBot: 500, // 底部加宽

    // 2. 颜色配置 (PJSK 配色)
    colors: {
        tap: 0x33ccff, // PJSK 蓝
        hold: 0x44ff44, // PJSK 绿
        holdBody: 0x228822,
        line: 0x88aaff, // 轨道线淡蓝
        judge: 0xff00aa, // 判定线洋红 (重点！)
        trackBg: 0x111122, // 轨道底色
    },
};


function getProjection(progress, laneIndex) {
    const nearZ = 1 / CONFIG.nearScale;
    const farZ = 1 / CONFIG.farScale;

    // 核心：Z轴反比例运动，产生加速感
    const currentZ = farZ - (farZ - nearZ) * progress;
    const scale = 1 / currentZ;

    const totalH = CONFIG.height;
    const vanishY = totalH * CONFIG.vanishPointY;
    const judgeY = totalH * CONFIG.judgementLineY;
    const distance = judgeY - vanishY;

    const y = vanishY + distance * (scale / CONFIG.nearScale);

    const currentTotalWidth =
        CONFIG.laneWidthBot * (scale / CONFIG.nearScale);
    const laneWidth = currentTotalWidth / CONFIG.laneCount;
    const centerOffset = laneIndex - (CONFIG.laneCount - 1) / 2;
    const x = centerOffset * laneWidth;

    return { x, y, scale, width: laneWidth };
}
export function createGame(container: HTMLDivElement) {
    console.log('window size', window.innerHeight, window.innerWidth);
    const app = new PIXI.Application({
        width: CONFIG.width,
        height: CONFIG.height,
        backgroundAlpha: 0,
        resolution: window.devicePixelRatio || 1,
    })

    container.appendChild(app.view as HTMLCanvasElement);

    const centerConatiner = new PIXI.Container();
    centerConatiner.x = app.screen.width / 2;
    centerConatiner.y = app.screen.height / 2
    app.stage.addChild(centerConatiner);

    const item = PIXI.Sprite.from('https://pixijs.io/examples/examples/assets/bunny.png');

    item.eventMode = 'dynamic';
    item.on('pointerdown', () => {
        console.log('clicked');
        item.scale.x *= 1.25;
    })

    centerConatiner.addChild(item);


    app.ticker.add(() => {
        item.rotation += 0.01;
    });

    return app;

}