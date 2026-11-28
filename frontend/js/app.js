(function () {
  const page = document.body.dataset.page;
  const { api, showMessage, formatDate, makeElement } = window.portal;
  let currentUser = null;

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function createEmpty(container, message) {
    container.replaceChildren(makeElement("p", "empty-state", message));
  }

  function renderActivities(container, activities) {
    container.replaceChildren();
    if (!activities.length) {
      createEmpty(container, "No activity yet. Complete a practice session to see it here.");
      return;
    }
    activities.forEach((activity) => {
      const row = makeElement("div", "activity-item");
      row.append(makeElement("span", "activity-marker"));
      const content = makeElement("div");
      content.append(makeElement("p", "", activity.description));
      content.append(makeElement("time", "", formatDate(activity.createdAt)));
      row.append(content);
      container.append(row);
    });
  }

  function requirePageRole(user) {
    if (page === "home" || page === "login" || page === "register") return true;
    if (page === "admin" && user.role !== "admin") {
      window.location.replace("dashboard.html");
      return false;
    }
    if (page !== "admin" && user.role !== "student") {
      window.location.replace("admin.html");
      return false;
    }
    return true;
  }

  function updateNavigation(user) {
    document.querySelectorAll(".nav-logout").forEach((button) => button.classList.remove("hidden"));
    document.querySelectorAll(".nav-login, .nav-register").forEach((link) => link.classList.add("hidden"));
    document.querySelectorAll(".nav-dashboard").forEach((link) => link.classList.remove("hidden"));
    document.querySelectorAll(".admin-only").forEach((link) => {
      link.classList.toggle("hidden", user.role !== "admin");
    });
    document.querySelectorAll(".topbar-user-name").forEach((item) => {
      item.textContent = user.fullName;
    });
    document.querySelectorAll(".avatar").forEach((item) => {
      item.textContent = user.fullName.charAt(0).toUpperCase();
    });
  }

  async function initialize() {
    const year = document.querySelector("[data-year]");
    if (year) year.textContent = new Date().getFullYear();

    const menuButton = document.querySelector(".menu-toggle");
    if (menuButton) {
      menuButton.addEventListener("click", () => {
        const nav = document.querySelector(".site-nav");
        const open = nav.classList.toggle("open");
        menuButton.setAttribute("aria-expanded", String(open));
      });
    }

    document.querySelectorAll(".nav-logout").forEach((button) => {
      button.addEventListener("click", async () => {
        try {
          await api("/auth/logout", { method: "POST" });
          window.location.assign("index.html");
        } catch (error) {
          window.alert(error.message);
        }
      });
    });

    if (page === "login") return setupLogin();
    if (page === "register") return setupRegister();

    if (page === "home") {
      try {
        const result = await api("/auth/me");
        currentUser = result.user;
        updateNavigation(currentUser);
      } catch (error) {
        if (error.status !== 401) console.error(error);
      }
      return;
    }

    try {
      const result = await api("/auth/me");
      currentUser = result.user;
      if (!requirePageRole(currentUser)) return;
      updateNavigation(currentUser);
      if (page === "dashboard") await loadDashboard();
      if (page === "aptitude") await setupAptitude();
      if (page === "coding") await setupCoding();
      if (page === "interview") await setupInterviews();
      if (page === "mock-tests") await setupMockTests();
      if (page === "progress") await loadProgress();
    } catch (error) {
      if (error.status === 401) {
        window.location.replace("login.html");
        return;
      }
      window.alert(error.message);
    }
  }

  function setupLogin() {
    const form = document.getElementById("login-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const message = document.getElementById("login-message");
      const values = Object.fromEntries(new FormData(form));
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      showMessage(message, "Signing in…");
      try {
        const result = await api("/auth/login", { method: "POST", body: values });
        window.location.assign(result.user.role === "admin" ? "admin.html" : "dashboard.html");
      } catch (error) {
        showMessage(message, error.message);
      } finally {
        button.disabled = false;
      }
    });
  }

  function setupRegister() {
    const form = document.getElementById("register-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const message = document.getElementById("register-message");
      const values = Object.fromEntries(new FormData(form));
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      showMessage(message, "Creating your account…");
      try {
        await api("/auth/register", { method: "POST", body: values });
        form.reset();
        showMessage(message, "Account created. You can now log in.", true);
      } catch (error) {
        showMessage(message, error.message);
      } finally {
        button.disabled = false;
      }
    });
  }

  async function loadDashboard() {
    const [data, profile] = await Promise.all([
      api("/students/dashboard"),
      api("/students/profile"),
    ]);
    setText("welcome-name", data.user.fullName.split(" ")[0]);
    setText("user-name", data.user.fullName);
    setText("stat-questions", data.stats.questionsAttempted);
    setText("stat-correct", data.stats.correctAnswers);
    setText("stat-tests", data.stats.mockTestsCompleted);
    setText("stat-coding", data.stats.codingSolutionsSaved);
    renderActivities(document.getElementById("recent-activities"), data.recentActivities);

    const profileForm = document.getElementById("profile-form");
    profileForm.elements.fullName.value = profile.user.fullName;
    profileForm.elements.email.value = profile.user.email;
    profileForm.elements.department.value = profile.user.department || "";
    profileForm.elements.college.value = profile.user.college || "";
    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const profileMessage = document.getElementById("profile-message");
      const submit = profileForm.querySelector("button[type=submit]");
      submit.disabled = true;
      try {
        const values = Object.fromEntries(new FormData(profileForm));
        const saved = await api("/students/profile", { method: "PUT", body: values });
        setText("welcome-name", saved.user.fullName.split(" ")[0]);
        document.querySelectorAll(".topbar-user-name").forEach((item) => {
          item.textContent = saved.user.fullName;
        });
        showMessage(profileMessage, "Profile updated.", true);
      } catch (error) {
        showMessage(profileMessage, error.message);
      } finally {
        submit.disabled = false;
      }
    }, { once: true });
  }

  async function setupAptitude() {
    const categorySelect = document.getElementById("aptitude-category");
    const content = document.getElementById("question-content");
    const position = document.getElementById("question-position");
    const previous = document.getElementById("question-prev");
    const next = document.getElementById("question-next");
    const submit = document.getElementById("question-submit");
    const resultPanel = document.getElementById("practice-result");
    let questions = [];
    let answers = new Map();
    let index = 0;

    function renderQuestion() {
      if (!questions.length) {
        createEmpty(content, "No questions in this category yet. An administrator can add questions from the admin dashboard.");
        position.textContent = "0 questions";
        previous.disabled = true;
        next.disabled = true;
        submit.classList.add("hidden");
        return;
      }
      const question = questions[index];
      content.replaceChildren();
      const topline = makeElement("div", "question-topline");
      topline.append(makeElement("span", "badge", question.category));
      topline.append(makeElement("span", "badge", question.difficulty));
      content.append(topline, makeElement("h2", "question-text", question.questionText));
      const options = makeElement("div", "option-list");
      question.options.forEach((option, optionIndex) => {
        const label = makeElement("label", "answer-option");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "answer";
        radio.value = String(optionIndex);
        radio.checked = answers.get(question._id) === optionIndex;
        radio.addEventListener("change", () => answers.set(question._id, optionIndex));
        label.append(radio, makeElement("span", "", option));
        options.append(label);
      });
      content.append(options);
      position.textContent = `Question ${index + 1} of ${questions.length}`;
      previous.disabled = index === 0;
      next.disabled = index === questions.length - 1;
      submit.classList.toggle("hidden", index !== questions.length - 1);
    }

    async function loadQuestions() {
      showMessage(document.getElementById("practice-message"), "");
      resultPanel.classList.add("hidden");
      index = 0;
      answers = new Map();
      content.replaceChildren(makeElement("p", "empty-state", "Loading questions…"));
      try {
        const result = await api(`/questions?category=${encodeURIComponent(categorySelect.value)}`);
        questions = result.questions;
        renderQuestion();
      } catch (error) {
        showMessage(document.getElementById("practice-message"), error.message);
      }
    }

    previous.addEventListener("click", () => { if (index > 0) { index -= 1; renderQuestion(); } });
    next.addEventListener("click", () => { if (index < questions.length - 1) { index += 1; renderQuestion(); } });
    categorySelect.addEventListener("change", loadQuestions);
    submit.addEventListener("click", async () => {
      submit.disabled = true;
      try {
        const result = await api("/questions/attempts", {
          method: "POST",
          body: {
            answers: questions.map((question) => ({
              questionId: question._id,
              selectedAnswer: answers.has(question._id) ? answers.get(question._id) : null,
            })),
          },
        });
        showPracticeResult(result.result);
        await loadPracticeHistory();
      } catch (error) {
        showMessage(document.getElementById("practice-message"), error.message);
      } finally {
        submit.disabled = false;
      }
    });
    await Promise.all([loadQuestions(), loadPracticeHistory()]);

    function showPracticeResult(result) {
      setText("result-summary", `${result.score} out of ${result.totalQuestions} correct · ${result.accuracy}% accuracy`);
      const review = document.getElementById("result-review");
      review.replaceChildren();
      result.results.forEach((item, resultIndex) => {
        const row = makeElement("article", "review-item");
        row.append(makeElement("p", "", `${resultIndex + 1}. ${item.questionText}`));
        const chosen = item.selectedAnswer === null ? "Not answered" : item.options[item.selectedAnswer];
        const answerText = item.options[item.correctAnswer];
        row.append(makeElement("small", item.isCorrect ? "correct-text" : "incorrect-text", `Your answer: ${chosen}. Correct answer: ${answerText}.`));
        if (item.explanation) row.append(makeElement("small", "", ` ${item.explanation}`));
        review.append(row);
      });
      resultPanel.classList.remove("hidden");
      resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function loadPracticeHistory() {
    const body = document.getElementById("practice-history");
    try {
      const result = await api("/questions/attempts");
      body.replaceChildren();
      if (!result.attempts.length) {
        body.append(makeCellRow(4, "No practice attempts yet."));
        return;
      }
      result.attempts.forEach((attempt) => {
        const row = document.createElement("tr");
        row.append(makeElement("td", "", attempt.category));
        row.append(makeElement("td", "", `${attempt.score}/${attempt.totalQuestions}`));
        row.append(makeElement("td", "", `${attempt.accuracy}%`));
        row.append(makeElement("td", "", formatDate(attempt.submittedAt)));
        body.append(row);
      });
    } catch (error) {
      body.replaceChildren(makeCellRow(4, error.message));
    }
  }

  function makeCellRow(span, message) {
    const row = document.createElement("tr");
    const cell = makeElement("td", "", message);
    cell.colSpan = span;
    row.append(cell);
    return row;
  }

  async function setupCoding() {
    const list = document.getElementById("coding-problem-list");
    const detail = document.getElementById("coding-detail");
    try {
      const result = await api("/coding");
      list.replaceChildren();
      if (!result.problems.length) {
        createEmpty(list, "No coding problems have been added yet.");
        return;
      }
      result.problems.forEach((problem) => {
        const button = makeElement("button", "problem-button");
        button.type = "button";
        button.dataset.id = problem._id;
        button.append(makeElement("strong", "", problem.title));
        button.append(makeElement("small", "", `${problem.topic} · ${problem.difficulty}`));
        button.addEventListener("click", () => selectProblem(problem, button));
        list.append(button);
      });
      await selectProblem(result.problems[0], list.querySelector("button"));
    } catch (error) {
      createEmpty(list, error.message);
    }

    async function selectProblem(problem, button) {
      list.querySelectorAll(".problem-button").forEach((item) => item.classList.toggle("active", item === button));
      detail.replaceChildren();
      const wrapper = makeElement("div", "problem-detail");
      wrapper.append(makeElement("span", "badge", `${problem.difficulty} · ${problem.topic}`));
      wrapper.append(makeElement("h2", "", problem.title));
      wrapper.append(makeElement("p", "", problem.description));
      [
        ["Input format", problem.inputFormat],
        ["Output format", problem.outputFormat],
        ["Constraints", problem.constraints],
        ["Sample input", problem.sampleInput],
        ["Sample output", problem.sampleOutput],
      ].filter((entry) => entry[1]).forEach(([title, value]) => {
        wrapper.append(makeElement("b", "", title));
        wrapper.append(makeElement("p", "", value));
      });
      const form = document.createElement("form");
      form.className = "form-stack";
      form.innerHTML = '<label>Language<select name="language"><option>JavaScript</option><option>Python</option><option>Java</option><option>C++</option></select></label><label>Your solution<textarea class="code-editor" name="solution" required maxlength="30000" placeholder="Write your solution here. It will be saved but not executed."></textarea></label><button class="button" type="submit">Save solution</button><p class="form-message" role="status"></p>';
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const buttonToDisable = form.querySelector("button");
        const message = form.querySelector(".form-message");
        buttonToDisable.disabled = true;
        try {
          const values = Object.fromEntries(new FormData(form));
          const saved = await api(`/coding/${problem._id}/attempt`, { method: "POST", body: values });
          showMessage(message, saved.message, true);
          await loadCodingHistory(problem._id, problem.title);
          form.reset();
        } catch (error) {
          showMessage(message, error.message);
        } finally {
          buttonToDisable.disabled = false;
        }
      });
      wrapper.append(form);
      detail.replaceChildren(wrapper);
      await loadCodingHistory(problem._id, problem.title);
    }
  }

  async function loadCodingHistory(problemId, problemTitle) {
    const body = document.getElementById("coding-history");
    try {
      const result = await api(`/coding/${problemId}/attempts`);
      body.replaceChildren();
      if (!result.submissions.length) {
        body.append(makeCellRow(3, "No saved solutions for this problem yet."));
        return;
      }
      result.submissions.forEach((submission) => {
        const row = document.createElement("tr");
        row.append(makeElement("td", "", problemTitle));
        row.append(makeElement("td", "", submission.language));
        row.append(makeElement("td", "", formatDate(submission.createdAt)));
        body.append(row);
      });
    } catch (error) {
      body.replaceChildren(makeCellRow(3, error.message));
    }
  }

  async function setupInterviews() {
    const container = document.getElementById("interview-list");
    const search = document.getElementById("interview-search");
    let category = "";
    let timer;

    async function load() {
      container.replaceChildren(makeElement("p", "empty-state", "Loading interview questions…"));
      try {
        const query = new URLSearchParams();
        if (category) query.set("category", category);
        if (search.value.trim()) query.set("search", search.value.trim());
        const result = await api(`/interviews?${query.toString()}`);
        container.replaceChildren();
        if (!result.questions.length) {
          createEmpty(container, "No matching interview questions yet.");
          return;
        }
        result.questions.forEach((question) => {
          const card = makeElement("article", "interview-card");
          const meta = makeElement("div");
          meta.append(makeElement("span", "badge", question.category === "HR" ? "HR" : "Technical"));
          meta.append(document.createTextNode(" "));
          meta.append(makeElement("span", "badge", question.topic));
          card.append(meta, makeElement("h3", "", question.question));
          const answer = makeElement("p", "hidden", question.answer || "No answer notes have been added for this question yet.");
          card.append(answer);
          const actions = makeElement("div", "card-actions");
          const showAnswer = makeElement("button", "mini-button", "Show notes");
          showAnswer.type = "button";
          showAnswer.addEventListener("click", () => {
            answer.classList.toggle("hidden");
            showAnswer.textContent = answer.classList.contains("hidden") ? "Show notes" : "Hide notes";
          });
          const save = makeElement("button", `mini-button${question.isSaved ? " saved" : ""}`, question.isSaved ? "Prepared ✓" : "Mark prepared");
          save.type = "button";
          save.addEventListener("click", async () => {
            save.disabled = true;
            try {
              const saved = await api(`/interviews/${question._id}/progress`, { method: "POST" });
              save.textContent = saved.saved ? "Prepared ✓" : "Mark prepared";
              save.classList.toggle("saved", saved.saved);
              showMessage(document.getElementById("interview-message"), saved.message, true);
            } catch (error) {
              showMessage(document.getElementById("interview-message"), error.message);
            } finally {
              save.disabled = false;
            }
          });
          actions.append(showAnswer, save);
          card.append(actions);
          container.append(card);
        });
      } catch (error) {
        createEmpty(container, error.message);
      }
    }

    document.querySelectorAll("[data-interview-category]").forEach((button) => {
      button.addEventListener("click", () => {
        category = button.dataset.interviewCategory;
        document.querySelectorAll("[data-interview-category]").forEach((item) => item.classList.toggle("active", item === button));
        load();
      });
    });
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(load, 250);
    });
    await load();
  }

  async function setupMockTests() {
    const list = document.getElementById("mock-test-list");
    const history = document.getElementById("mock-history");
    let currentTest = null;
    let currentIndex = 0;
    let answers = new Map();
    let remainingSeconds = 0;
    let timerId = null;
    let submitting = false;

    async function loadTests() {
      try {
        const result = await api("/mock-tests");
        list.replaceChildren();
        if (!result.tests.length) {
          createEmpty(list, "No mock tests are published yet. Check back after your administrator adds one.");
          return;
        }
        result.tests.forEach((test) => {
          const card = makeElement("article", "test-card");
          card.append(makeElement("span", "badge", `${test.questionCount} questions`));
          card.append(makeElement("h3", "", test.title));
          card.append(makeElement("p", "", test.description || "A focused placement preparation test."));
          const meta = makeElement("div", "test-meta");
          meta.append(makeElement("span", "", `◷ ${test.duration} min`));
          meta.append(makeElement("span", "", `${test.totalMarks} marks`));
          card.append(meta);
          const start = makeElement("button", "button", "Start test");
          start.type = "button";
          start.addEventListener("click", () => startTest(test._id));
          card.append(start);
          list.append(card);
        });
      } catch (error) {
        createEmpty(list, error.message);
      }
    }

    async function startTest(id) {
      try {
        const result = await api(`/mock-tests/${id}`);
        currentTest = result.test;
        currentIndex = 0;
        answers = new Map();
        remainingSeconds = currentTest.duration * 60;
        setText("test-title", currentTest.title);
        setText("test-description", currentTest.description);
        list.classList.add("hidden");
        document.getElementById("mock-result").classList.add("hidden");
        document.getElementById("mock-test-run").classList.remove("hidden");
        renderTestQuestion();
        updateTimer();
        timerId = window.setInterval(() => {
          remainingSeconds -= 1;
          updateTimer();
          if (remainingSeconds <= 0) submitTest(true);
        }, 1000);
      } catch (error) {
        showMessage(document.getElementById("test-message"), error.message);
      }
    }

    function renderTestQuestion() {
      const container = document.getElementById("test-question");
      const question = currentTest.questions[currentIndex];
      container.replaceChildren();
      const topline = makeElement("div", "question-topline");
      topline.append(makeElement("span", "badge", question.category));
      topline.append(makeElement("span", "badge", question.difficulty));
      container.append(topline, makeElement("h2", "question-text", question.questionText));
      const options = makeElement("div", "option-list");
      question.options.forEach((option, optionIndex) => {
        const label = makeElement("label", "answer-option");
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "test-answer";
        input.checked = answers.get(question._id) === optionIndex;
        input.addEventListener("change", () => answers.set(question._id, optionIndex));
        label.append(input, makeElement("span", "", option));
        options.append(label);
      });
      container.append(options);
      setText("test-position", `Question ${currentIndex + 1} of ${currentTest.questions.length}`);
      document.getElementById("test-prev").disabled = currentIndex === 0;
      document.getElementById("test-next").disabled = currentIndex === currentTest.questions.length - 1;
    }

    function updateTimer() {
      const minutes = Math.floor(Math.max(remainingSeconds, 0) / 60);
      const seconds = Math.max(remainingSeconds, 0) % 60;
      setText("test-timer", `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`);
    }

    async function submitTest(autoSubmitted = false) {
      if (submitting || !currentTest) return;
      if (!autoSubmitted && !window.confirm("Submit this test now? Unanswered questions will be marked incorrect.")) return;
      submitting = true;
      document.getElementById("test-submit").disabled = true;
      window.clearInterval(timerId);
      try {
        const result = await api(`/mock-tests/${currentTest.id}/submit`, {
          method: "POST",
          body: {
            answers: currentTest.questions.map((question) => ({
              questionId: question._id,
              selectedAnswer: answers.has(question._id) ? answers.get(question._id) : null,
            })),
          },
        });
        document.getElementById("mock-test-run").classList.add("hidden");
        document.getElementById("mock-result").classList.remove("hidden");
        const target = document.getElementById("mock-result-content");
        target.replaceChildren(makeElement("p", "result-score", `${result.result.score} / ${result.result.totalQuestions} correct · ${result.result.accuracy}% accuracy`));
        target.append(makeElement("p", "muted", autoSubmitted ? "Time expired; your answers were submitted automatically." : "Your score was calculated from the stored answer key."));
        const review = makeElement("div", "review-list");
        result.result.results.forEach((item, index) => {
          const entry = makeElement("article", "review-item");
          entry.append(makeElement("p", "", `${index + 1}. ${item.questionText}`));
          const selected = item.selectedAnswer === null ? "Not answered" : item.options[item.selectedAnswer];
          entry.append(makeElement("small", item.isCorrect ? "correct-text" : "incorrect-text", `Your answer: ${selected}. Correct answer: ${item.options[item.correctAnswer]}.`));
          if (item.explanation) entry.append(makeElement("small", "", ` ${item.explanation}`));
          review.append(entry);
        });
        target.append(review);
        await loadMockHistory();
        await loadTests();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (error) {
        showMessage(document.getElementById("test-message"), error.message);
        if (remainingSeconds > 0) timerId = window.setInterval(() => {
          remainingSeconds -= 1;
          updateTimer();
          if (remainingSeconds <= 0) submitTest(true);
        }, 1000);
      } finally {
        submitting = false;
        document.getElementById("test-submit").disabled = false;
      }
    }

    document.getElementById("test-prev").addEventListener("click", () => {
      if (currentIndex > 0) { currentIndex -= 1; renderTestQuestion(); }
    });
    document.getElementById("test-next").addEventListener("click", () => {
      if (currentIndex < currentTest.questions.length - 1) { currentIndex += 1; renderTestQuestion(); }
    });
    document.getElementById("test-submit").addEventListener("click", () => submitTest(false));
    await Promise.all([loadTests(), loadMockHistory()]);

    async function loadMockHistory() {
      try {
        const result = await api("/mock-tests/attempts");
        history.replaceChildren();
        if (!result.attempts.length) {
          history.append(makeCellRow(4, "No mock test attempts yet."));
          return;
        }
        result.attempts.forEach((attempt) => {
          const row = document.createElement("tr");
          row.append(makeElement("td", "", attempt.testId ? attempt.testId.title : "Mock test"));
          row.append(makeElement("td", "", `${attempt.score}/${attempt.totalQuestions}`));
          row.append(makeElement("td", "", `${attempt.accuracy}%`));
          row.append(makeElement("td", "", formatDate(attempt.submittedAt)));
          history.append(row);
        });
      } catch (error) {
        history.replaceChildren(makeCellRow(4, error.message));
      }
    }
  }

  async function loadProgress() {
    const result = await api("/progress");
    setText("progress-attempted", result.summary.questionsAttempted);
    setText("progress-correct", result.summary.correctAnswers);
    setText("progress-accuracy", `${result.summary.accuracy}%`);
    setText("progress-tests", result.summary.mockTestsCompleted);

    const categories = document.getElementById("category-progress");
    categories.replaceChildren();
    const entries = Object.entries(result.categories);
    if (!entries.length) createEmpty(categories, "Complete practice questions to see category results.");
    entries.forEach(([name, value]) => {
      const row = makeElement("div", "category-row");
      row.append(makeElement("span", "", name));
      row.append(makeElement("small", "", `${value.correct}/${value.attempted} correct · ${value.accuracy}%`));
      const track = makeElement("div", "progress-track");
      const fill = document.createElement("span");
      fill.style.width = `${value.accuracy}%`;
      track.append(fill);
      row.append(track);
      categories.append(row);
    });

    const otherProgress = document.getElementById("other-progress");
    otherProgress.replaceChildren();
    [
      ["Coding solutions saved", result.summary.codingSolutionsSaved, "coding.html"],
      ["Interview prompts prepared", result.summary.interviewQuestionsPrepared, "interview.html"],
    ].forEach(([label, count, href]) => {
      const link = makeElement("a", "module-row");
      link.href = href;
      link.append(makeElement("span", "module-icon blue", "✓"));
      const text = makeElement("span");
      text.append(makeElement("b", "", label), makeElement("small", "", `${count} saved so far`));
      link.append(text, makeElement("span", "module-arrow", "→"));
      otherProgress.append(link);
    });

    const history = document.getElementById("progress-history");
    history.replaceChildren();
    if (!result.attempts.length) history.append(makeCellRow(4, "No scored attempts yet."));
    result.attempts.forEach((attempt) => {
      const row = document.createElement("tr");
      row.append(makeElement("td", "", attempt.testId ? "Mock test" : attempt.category));
      row.append(makeElement("td", "", `${attempt.score}/${attempt.totalQuestions}`));
      row.append(makeElement("td", "", `${attempt.accuracy}%`));
      row.append(makeElement("td", "", formatDate(attempt.submittedAt)));
      history.append(row);
    });
    renderActivities(document.getElementById("progress-activities"), result.recentActivities);
  }

  initialize();
})();
