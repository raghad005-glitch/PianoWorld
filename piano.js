
const keyboard = document.getElementById("pianoKeyboard");     // صندوق المفاتيح
const playMode = document.getElementById("playMode");          // زر Play Mode
const learnMode = document.getElementById("learnMode");        // زر Learn Mode
const songControls = document.getElementById("songControls");  // أدوات اختيار الأغنية
const songSelect = document.getElementById("songSelect");      // قائمة الأغاني

// رسالة نهاية الأغنية؛ إن لم يوجد العنصر نستخدم بديلاً حتى لا يتوقف الكود
const currentNote = document.getElementById("currentNote") || { textContent: "" };


/* ---------- 1.2 البيانات ---------- */

// المفاتيح البيضاء (من C4 إلى C6)
const notes = [
    "C4", "D4", "E4", "F4", "G4", "A4", "B4",
    "C5", "D5", "E5", "F5", "G5", "A5", "B5", "C6"
];

// أزرار الكيبورد المقابلة للمفاتيح البيضاء (بنفس الترتيب)
const computerKeys = [
    "A", "S", "D", "F", "G", "H", "J",
    "K", "L", ";", "'", "Z", "X", "C", "V"
];

// المفاتيح السوداء: position = رقم المفتاح الأبيض الذي تقع بعده
const blackNotes = [
    { note: "C#4", position: 1 },
    { note: "D#4", position: 2 },
    { note: "F#4", position: 4 },
    { note: "G#4", position: 5 },
    { note: "A#4", position: 6 },
    { note: "C#5", position: 8 },
    { note: "D#5", position: 9 },
    { note: "F#5", position: 11 },
    { note: "G#5", position: 12 },
    { note: "A#5", position: 13 }
];

// الأغاني: قائمة نوتات بالترتيب الذي يجب أن يضغطه المتعلّم
const songs = {

    london: [
        "G4", "A4", "G4", "F4", "E4", "F4", "G4",
        "D4", "E4", "F4", "E4", "F4", "G4",
        "G4", "A4", "G4", "F4", "E4", "F4", "G4",
        "D4", "G4", "E4", "C4"
    ],

    twinkle: [
        "C4", "C4", "G4", "G4", "A4", "A4", "G4",
        "F4", "F4", "E4", "E4", "D4", "D4", "C4",
        "G4", "G4", "F4", "F4", "E4", "E4", "D4",
        "G4", "G4", "F4", "F4", "E4", "E4", "D4",
        "C4", "C4", "G4", "G4", "A4", "A4", "G4",
        "F4", "F4", "E4", "E4", "D4", "D4", "C4"
    ],

    frere: [
        "C4", "D4", "E4", "C4",
        "C4", "D4", "E4", "C4",
        "E4", "F4", "G4",
        "E4", "F4", "G4",
        "G4", "A4", "G4", "F4", "E4", "C4",
        "G4", "A4", "G4", "F4", "E4", "C4",
        "C4", "G4", "C4",
        "C4", "G4", "C4"
    ]
};

// التردد (بالهرتز) لكل نوتة في الأوكتاف الرابع
const frequencies = {
    "C": 261.63, "C#": 277.18,
    "D": 293.66, "D#": 311.13,
    "E": 329.63,
    "F": 349.23, "F#": 369.99,
    "G": 392.00, "G#": 415.30,
    "A": 440.00, "A#": 466.16,
    "B": 493.88
};


/* ---------- 1.3 الحالة (متغيرات تتغير أثناء الاستخدام) ---------- */

let mode = "play";            // الوضع الحالي: "play" أو "learn"
let selectedSong = "london";  // الأغنية المختارة
let currentIndex = 0;         // رقم النوتة المطلوبة الآن في الأغنية
let learning = false;         // هل بدأ التعلّم فعلاً (بعد الضغط على Start)؟
let audioContext;             // محرك الصوت (يُنشأ عند أول ضغطة)


/* ---------- 1.4 بناء المفاتيح ---------- */

// المفاتيح البيضاء
notes.forEach((note, index) => {

    const key = document.createElement("div");

    key.className = "white-key";
    key.dataset.note = note;
    key.innerHTML = `<span>${computerKeys[index]}</span>`;   // الحرف المكتوب على المفتاح

    key.addEventListener("click", () => pressNote(note));

    keyboard.appendChild(key);
});

// المفاتيح السوداء (موضعها = رقم المفتاح الأبيض ÷ عدد المفاتيح × 100)
blackNotes.forEach(item => {

    const key = document.createElement("div");

    key.className = "black-key";
    key.dataset.note = item.note;
    key.style.left = (item.position / notes.length * 100) + "%";

    key.addEventListener("click", () => pressNote(item.note));

    keyboard.appendChild(key);
});


/* ---------- 1.5 الصوت ---------- */

// يصنع صوت البيانو: نغمة أساسية + توافقيات تخبو تدريجياً
function playSound(note) {

    // إنشاء محرك الصوت مرة واحدة فقط
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    // تقسيم اسم النوتة: "C#4" ← الاسم "C#" والأوكتاف 4
    const match = note.match(/^([A-G]#?)(\d)$/);
    if (!match) return;

    // كل أوكتاف أعلى يضاعف التردد، وكل أوكتاف أدنى ينصّفه
    const frequency = frequencies[match[1]] * Math.pow(2, Number(match[2]) - 4);

    const now = audioContext.currentTime;

    // التحكم بالصوت العام: ضربة سريعة ثم تلاشٍ خلال 1.8 ثانية
    const master = audioContext.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    master.connect(audioContext.destination);

    // التوافقيات: ratio = مضاعف التردد، volume = شدّتها
    const harmonics = [
        { ratio: 1, volume: 1 },
        { ratio: 2, volume: 0.35 },
        { ratio: 3, volume: 0.15 },
        { ratio: 4, volume: 0.07 },
        { ratio: 5, volume: 0.03 }
    ];

    harmonics.forEach(partial => {

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency * partial.ratio;
        gain.gain.value = partial.volume;

        oscillator.connect(gain);
        gain.connect(master);

        oscillator.start(now);
        oscillator.stop(now + 1.85);
    });
}


/* ---------- 1.6 وظائف مساعدة ---------- */

// إزالة التمييز الذهبي عن أي مفتاح مضاء في وضع التعلّم
function clearHighlight() {
    document.querySelectorAll(".highlight").forEach(key => {
        key.classList.remove("highlight");
    });
}

// وميض قصير على المفتاح المضغوط (ليظهر أنه ضُغط)
function flashKey(note) {
    const key = keyboard.querySelector(`[data-note="${note}"]`);
    if (!key) return;

    key.classList.add("active");
    setTimeout(() => key.classList.remove("active"), 150);
}

// إعادة وضع التعلّم إلى البداية (دون بدء الأغنية)
function resetLearning() {
    learning = false;
    currentIndex = 0;
    currentNote.textContent = "";
    clearHighlight();
}

// إضاءة النوتة التالية المطلوبة في الأغنية
function showNextNote() {

    clearHighlight();

    const note = songs[selectedSong][currentIndex];
    const key = keyboard.querySelector(`[data-note="${note}"]`);

    if (key) {
        key.classList.add("highlight");
    }
}

// بدء الأغنية (أو إعادتها من الأول)
function startLearning() {
    selectedSong = songSelect.value;
    resetLearning();
    learning = true;
    showNextNote();
}


/* ---------- 1.7 الضغط على نوتة ---------- */

function pressNote(note) {

    playSound(note);
    flashKey(note);

    // في وضع التعلّم بعد الضغط على Start: نتحقق هل هذه هي النوتة المطلوبة
    if (mode !== "learn" || !learning) return;

    const song = songs[selectedSong];

    if (note !== song[currentIndex]) return;   // ضغطة خاطئة: ننتظر الصحيحة

    currentIndex++;

    if (currentIndex >= song.length) {
        // انتهت الأغنية
        learning = false;
        clearHighlight();
        currentNote.textContent = "✦ Excellent! You finished the song!";
    } else {
        showNextNote();
    }
}


/* ---------- 1.8 تبديل الوضعين واختيار الأغنية ---------- */

function setMode(newMode) {
    mode = newMode;

    playMode.classList.toggle("active", mode === "play");
    learnMode.classList.toggle("active", mode === "learn");
    songControls.classList.toggle("show", mode === "learn");

    resetLearning();
}

playMode.addEventListener("click", () => setMode("play"));
learnMode.addEventListener("click", () => setMode("learn"));

// تغيير الأغنية من القائمة
songSelect.addEventListener("change", () => {
    selectedSong = songSelect.value;
    resetLearning();
});

// أزرار Start Learning و Restart
document.getElementById("startSong").addEventListener("click", startLearning);
document.getElementById("restartSong").addEventListener("click", startLearning);


/* ---------- 1.9 العزف بأزرار الكيبورد ---------- */

document.addEventListener("keydown", event => {

    if (event.repeat) return;   // تجاهل تكرار الضغط عند إبقاء الزر

    // لا نعزف أثناء الكتابة في حقل نص أو قائمة
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const index = computerKeys.indexOf(event.key.toUpperCase());

    if (index !== -1) {
        event.preventDefault();
        pressNote(notes[index]);
    }
});


/* ==========================================================
   2) شريط الفيديوهات (قسم Share Your Performance)
   ========================================================== */

const videoCarousel = document.getElementById("videoCarousel");
const nextVideo = document.getElementById("nextVideo");
const prevVideo = document.getElementById("prevVideo");

// كل ضغطة تحرّك الشريط بمقدار عرضه (والحركة ناعمة من CSS)
if (videoCarousel && nextVideo && prevVideo) {

    nextVideo.addEventListener("click", () => {
        videoCarousel.scrollLeft += videoCarousel.clientWidth;
    });

    prevVideo.addEventListener("click", () => {
        videoCarousel.scrollLeft -= videoCarousel.clientWidth;
    });
}
