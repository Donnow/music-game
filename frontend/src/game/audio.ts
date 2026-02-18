
type AudioSystem = {
    audio: HTMLAudioElement | null;
    isPlaying: boolean;
    isMuted: boolean;
    musicUrl: string;
    btn: HTMLButtonElement | null;

    init: () => void;
    start: () => void;
    toggle: () => void;
    updateButton: () => void;
    getCurrentTime: () => number;
    setBtn: (btn: HTMLButtonElement) => void;
}

export function createAudioSystem(): AudioSystem {
    const audioSystem: AudioSystem = {
        audio: null,
        isPlaying: false,
        isMuted: false,
        musicUrl: "./1.mp3",
        btn: null,

        init() {
            this.audio = new Audio(this.musicUrl);
            this.audio.loop = true;
            this.audio.volume = 0.5;

            this.audio.addEventListener("canplaythrough", () => {
                console.log("音频加载完成");
            });

            this.audio.addEventListener("error", (e) => {
                console.warn("音频加载失败，游戏将在无音乐模式下运行", e);
            });
        },

        start() {
            if (this.audio && !this.isPlaying) {
                this.audio
                    .play()
                    .then(() => {
                        this.isPlaying = true;
                        console.log("音乐播放成功");
                    })
                    .catch((err) => {
                        console.warn("音乐播放失败", err);
                    });
            }
        },
        toggle() {
            if (!this.audio) return;

            if (this.isMuted) {
                // 开启音乐
                this.audio.muted = false;
                this.isMuted = false;
                if (!this.isPlaying) {
                    this.start();
                }
            } else {
                // 静音
                this.audio.muted = true;
                this.isMuted = true;
            }
            this.updateButton();
        },

        updateButton() {
            if (!this.btn) return;
            if (this.isMuted) {
                this.btn.textContent = "🔇 音乐: 关";
            } else {
                this.btn.textContent = "🔊 音乐: 开";
            }
        },

        getCurrentTime() {
            return this.audio ? this.audio.currentTime * 1000 : 0;
        },
        setBtn(btn: HTMLButtonElement) {
            this.btn = btn;
            this.updateButton();
        }
    }

    return audioSystem;

}
