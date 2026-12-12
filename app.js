console.log("Habitly is alive");

const defaultHabits = [
  { id: 1, name: "Drink water", emoji: "💧", completedDates: [] },
  { id: 2, name: "Read a book", emoji: "📚", completedDates: [] },
  { id: 3, name: "Morning run", emoji: "🏃", completedDates: [] },
  { id: 4, name: "Meditate", emoji: "🧘", completedDates: [] },
  { id: 5, name: "Write journal", emoji: "✍️", completedDates: [] }
];

const STORAGE_KEY = "habitly-habits";

function loadHabits() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error("Could not load habits", error);
  }
  return defaultHabits;
}


function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (error) {
    console.error("Could not save habits", error);
  }
}

let habits = loadHabits();
let currentFilter = "all";
let firstRender = true;
let newHabitId = null;
let lastToggledId = null;

function getToday() {
  return new Date().toLocaleDateString("en-CA");
}

function getDateString(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-CA");
}

function calculateStreak(completedDates) {
  let streak = 0;
  let daysAgo = 0;

  if (!completedDates.includes(getDateString(0))) {
    daysAgo = 1;
  }

  while (completedDates.includes(getDateString(daysAgo))) {
    streak++;
    daysAgo++;
  }

  return streak;
}

function createHabitCard(habit) {
  const doneToday = habit.completedDates.includes(getToday());
  const streak = calculateStreak(habit.completedDates);
  const fadeIn = firstRender || habit.id === newHabitId;
  const justToggled = habit.id === lastToggledId;
  const justDone = doneToday && justToggled;
  return `
    <li class="habit-card" ${fadeIn ? 'fade-in' : ""}">
      <div class="habit-top">
        <span class="habit-emoji">${habit.emoji}</span>
        <div class="habit-info">
          <h2 class="habit-name">${habit.name}</h2>
          <p class="habit-streak ${justToggled ? "bump" : ""}">🔥 ${streak} day streak</p>
        </div>
        <button type="button" class="delete-btn" data-id="${habit.id}" aria-label="Delete habit">🗑️</button>
      </div>
      <button type="button" class="complete-btn ${doneToday ? "done" : ""}" data-id="${habit.id}">${doneToday ? "Done ✓" : "Complete"}</button>
    </li>
  `;
}

const habitList = document.getElementById("habitList");
const chart = document.getElementById("chart");

function updateSummary() {
  const today = getToday();
  const last7 = getLast7Days();

  const doneCount = habits.filter(function (habit) {
    return habit.completedDates.includes(today);
  }).length;

  let bestStreak = 0;
  habits.forEach(function (habit) {
    const streak = calculateStreak(habit.completedDates);
    if (streak > bestStreak) {
      bestStreak = streak;
    }
  });

  let weekRate = 0;
  if (habits.length > 0) {
    let totalDone = 0;
    last7.forEach(function (date) {
      habits.forEach(function (habit) {
        if (habit.completedDates.includes(date)) {
          totalDone++;
        }
      });
    });
    weekRate = Math.round((totalDone / (habits.length * 7)) * 100);
  }

  document.getElementById("doneToday").textContent = doneCount + "/" + habits.length;
  document.getElementById("bestStreak").textContent = bestStreak + (bestStreak === 1 ? " day" : " days");
  document.getElementById("weekRate").textContent = weekRate + "%";
}

function getVisibleHabits() {
  const today = getToday();

  if (currentFilter === "done") {
    return habits.filter(function (habit) {
      return habit.completedDates.includes(today);
    });
  }

  if (currentFilter === "pending") {
    return habits.filter(function (habit) {
      return !habit.completedDates.includes(today);
    });
  }

  return habits;
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    days.push(getDateString(i));
  }
  return days;
}

function getDayPercent(dateString) {
  if (habits.length === 0) return 0;

  const doneCount = habits.filter(function (habit) {
    return habit.completedDates.includes(dateString);
  }).length;

  return Math.round((doneCount / habits.length) * 100);
}

function getDayName(dateString) {
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" });
}

function renderChart() {
  const today = getToday();

  chart.innerHTML = getLast7Days().map(function (date) {
    const percent = getDayPercent(date);
    const isToday = date === today;

    return `
      <div class="bar-col ${isToday ? "today" : ""}">
        <span class="bar-percent">${percent}%</span>
        <div class="bar-track">
          <div class="bar-fill" style="height: ${percent}%"></div>
        </div>
        <span class="bar-day">${getDayName(date)}</span>
      </div>
    `;
  }).join("");
}

function renderHabits() {
  const visible = getVisibleHabits();

  if (habits.length === 0) {
    habitList.innerHTML = `<li class="empty-state">No habits yet. Add your first one above 🌱</li>`;
  } else if (visible.length === 0) {
    habitList.innerHTML = `<li class="empty-state">No habits match this filter.</li>`;
  } else {
    habitList.innerHTML = visible.map(createHabitCard).join("");
  }

  updateSummary();
  renderChart();
  saveHabits();
  firstRender = false;
  newHabitId = null;
  lastToggledId = null;
}

renderHabits();

habitList.addEventListener("click", function (event) {
  const deleteBtn = event.target.closest(".delete-btn");
  if (!deleteBtn) return;

  const id = Number(deleteBtn.dataset.id);

  if (confirm("Delete this habit?")) {
    habits = habits.filter(function (habit) {
      return habit.id !== id;
    });
    renderHabits();
  }
});

habitList.addEventListener("click", function (event) {
  const completeBtn = event.target.closest(".complete-btn");
  if (!completeBtn) return;

  const id = Number(completeBtn.dataset.id);
  const habit = habits.find(function (h) {
    return h.id === id;
  });
  const today = getToday();

  if (habit.completedDates.includes(today)) {
    habit.completedDates = habit.completedDates.filter(function (d) {
      return d !== today;
    });
  } else {
    habit.completedDates.push(today);
  }

  lastToggledId = id;
  renderHabits();
});

let selectedEmoji = "💧";

const addForm = document.getElementById("addForm");
const habitInput = document.getElementById("habitInput");
const emojiPicker = document.getElementById("emojiPicker");
const formMessage = document.getElementById("formMessage");

emojiPicker.addEventListener("click", function (event) {
  const option = event.target.closest(".emoji-option");
  if (!option) return;

  document.querySelectorAll(".emoji-option").forEach(function (btn) {
    btn.classList.remove("selected");
  });
  option.classList.add("selected");
  selectedEmoji = option.dataset.emoji;
});

addForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = habitInput.value.trim();

  if (name === "") {
    formMessage.textContent = "Please type a habit name first 🙂";
    return;
  }

  const isDuplicate = habits.some(function (habit) {
    return habit.name.toLowerCase() === name.toLowerCase();
  });

  if (isDuplicate) {
    formMessage.textContent = "You already have that habit!";
    return;
  }

  habits.push({
    id: Date.now(),
    name: name,
    emoji: selectedEmoji,
    completedDates: []
  });
  newHabitId = habits[habits.length - 1].id;

  habitInput.value = "";
  formMessage.textContent = "";
  renderHabits();
});

const fallbackQuotes = [
  { quote: "Small steps every day lead to big change.", author: "Unknown" },
  { quote: "We are what we repeatedly do.", author: "Will Durant" },
  { quote: "It always seems impossible until it is done.", author: "Nelson Mandela" }
];

const quoteText = document.getElementById("quoteText");
const quoteAuthor = document.getElementById("quoteAuthor");

function showQuote(quote, author) {
  quoteText.textContent = "\u201C" + quote + "\u201D";
  quoteAuthor.textContent = "\u2014 " + author;
}

async function loadQuote() {
  quoteText.textContent = "Loading...";
  quoteAuthor.textContent = "";

  try {
    const response = await fetch("https://dummyjson.com/quotes/random");
    if (!response.ok) {
      throw new Error("Bad response");
    }
    const data = await response.json();
    showQuote(data.quote, data.author);
  } catch (error) {
    const random = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
    showQuote(random.quote, random.author);
  }
}

loadQuote();

const filters = document.getElementById("filters");

filters.addEventListener("click", function (event) {
  const btn = event.target.closest(".filter-btn");
  if (!btn) return;

  currentFilter = btn.dataset.filter;

  document.querySelectorAll(".filter-btn").forEach(function (b) {
    b.classList.toggle("active", b === btn);
  });

  renderHabits();
});

const THEME_KEY = "habitly-theme";
const themeToggle = document.getElementById("themeToggle");

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.error("Could not save theme", error);
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

function getStartingTheme() {
  const saved = getSavedTheme();
  if (saved === "dark" || saved === "light") {
    return saved;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

applyTheme(getStartingTheme());

themeToggle.addEventListener("click", function () {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  saveTheme(next);
});