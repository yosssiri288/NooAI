const photoInput = document.getElementById("photoInput");
const albumGrid = document.getElementById("albumGrid");
const emptyState = document.getElementById("emptyState");
const photoCount = document.getElementById("photoCount");

const lightbox = document.getElementById("lightbox");
const swipeArea = document.getElementById("swipeArea");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxTitle = document.getElementById("lightboxTitle");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxDate = document.getElementById("lightboxDate");
const imagePosition = document.getElementById("imagePosition");

const STORAGE_KEY = "little-memory-album-v2";
let memories = [];
let activeIndex = 0;
let touchStartX = 0;
let touchStartY = 0;

try {
  memories = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
} catch {
  memories = [];
}
renderAlbum();

photoInput.addEventListener("change", async (event) => {
  const files = Array.from(event.target.files || []);
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    try {
      const imageData = await resizeImage(file);
      const title = prompt("ตั้งชื่อความทรงจำนี้", file.name.replace(/\.[^.]+$/, ""));
      const caption = prompt("อยากเขียนอะไรไว้ใต้รูปไหม? (เว้นว่างได้)", "") || "";
      memories.unshift({
        id: makeId(),
        image: imageData,
        title: title?.trim() || "ความทรงจำของเรา",
        caption: caption.trim(),
        date: new Date().toLocaleDateString("th-TH", {
          year: "numeric", month: "short", day: "numeric"
        })
      });
    } catch {
      alert("เพิ่มรูปไม่สำเร็จ ลองเลือกรูปอื่นอีกครั้งนะ");
    }
  }
  saveMemories();
  renderAlbum();
  photoInput.value = "";
});

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function saveMemories() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
  } catch {
    alert("พื้นที่จัดเก็บของเบราว์เซอร์อาจเต็ม ลองใช้รูปที่มีขนาดเล็กลงนะ");
  }
}

function renderAlbum() {
  albumGrid.innerHTML = "";
  photoCount.textContent = `${memories.length} ${memories.length === 1 ? "memory" : "memories"}`;
  if (!memories.length) {
    albumGrid.appendChild(emptyState);
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  memories.forEach((memory, index) => {
    const card = document.createElement("article");
    card.className = "memory-card";
    card.style.setProperty("--tilt", index % 2 === 0 ? "-1deg" : "1deg");

    const img = document.createElement("img");
    img.src = memory.image;
    img.alt = memory.title;

    const title = document.createElement("h3");
    title.textContent = memory.title;

    const caption = document.createElement("p");
    caption.textContent = memory.caption || "เก็บช่วงเวลานี้ไว้ในใจ ♡";

    const date = document.createElement("span");
    date.className = "date";
    date.textContent = memory.date;

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "ลบรูป";
    deleteButton.addEventListener("click", (event) => {
      event.stopPropagation();
      if (confirm("ต้องการลบความทรงจำนี้ใช่ไหม?")) {
        memories.splice(index, 1);
        saveMemories();
        renderAlbum();
      }
    });

    actions.appendChild(deleteButton);
    card.append(img, title, caption, date, actions);
    card.addEventListener("click", () => openLightbox(index));
    albumGrid.appendChild(card);
  });
}

function openLightbox(index) {
  if (!memories.length) return;
  activeIndex = index;
  updateLightbox();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function updateLightbox() {
  const memory = memories[activeIndex];
  lightboxImage.src = memory.image;
  lightboxImage.alt = memory.title;
  lightboxTitle.textContent = memory.title;
  lightboxCaption.textContent = memory.caption;
  lightboxDate.textContent = memory.date;
  imagePosition.textContent = `${activeIndex + 1} / ${memories.length}`;
}

function showPrevious() {
  if (!memories.length) return;
  activeIndex = (activeIndex - 1 + memories.length) % memories.length;
  updateLightbox();
}

function showNext() {
  if (!memories.length) return;
  activeIndex = (activeIndex + 1) % memories.length;
  updateLightbox();
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.getElementById("closeLightbox").addEventListener("click", closeLightbox);
document.getElementById("prevPhoto").addEventListener("click", showPrevious);
document.getElementById("nextPhoto").addEventListener("click", showNext);

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

// Swipe gesture for phones and tablets
swipeArea.addEventListener("touchstart", (event) => {
  if (event.touches.length !== 1) return;
  touchStartX = event.touches[0].clientX;
  touchStartY = event.touches[0].clientY;
}, { passive: true });

swipeArea.addEventListener("touchend", (event) => {
  if (event.changedTouches.length !== 1) return;
  const dx = event.changedTouches[0].clientX - touchStartX;
  const dy = event.changedTouches[0].clientY - touchStartY;

  // Only treat a clear horizontal gesture as a slide
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    if (dx < 0) showNext();
    else showPrevious();
  }
}, { passive: true });

// Keyboard controls on desktop
document.addEventListener("keydown", (event) => {
  if (!lightbox.classList.contains("open")) return;
  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft") showPrevious();
  if (event.key === "ArrowRight") showNext();
});
