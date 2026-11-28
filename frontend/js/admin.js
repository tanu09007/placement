(function () {
  if (document.body.dataset.page !== "admin") return;

  const { api, showMessage, formatDate, makeElement } = window.portal;
  const form = document.getElementById("admin-content-form");
  const list = document.getElementById("admin-content-list");
  const message = document.getElementById("admin-message");
  const formTitle = document.getElementById("admin-form-title");
  const cancelEdit = document.getElementById("admin-cancel-edit");
  let activeKind = "questions";
  let records = [];

  const settings = {
    questions: {
      label: "aptitude question",
      path: "/questions",
      title: (record) => record.questionText,
      detail: (record) => `${record.category} · ${record.difficulty}`,
    },
    coding: {
      label: "coding problem",
      path: "/coding",
      title: (record) => record.title,
      detail: (record) => `${record.topic} · ${record.difficulty}`,
    },
    interviews: {
      label: "interview question",
      path: "/interviews",
      title: (record) => record.question,
      detail: (record) => `${record.category} · ${record.topic}`,
    },
    tests: {
      label: "mock test",
      path: "/mock-tests",
      title: (record) => record.title,
      detail: (record) => `${record.duration} minutes · ${record.questionIds.length} questions · ${record.isActive ? "Active" : "Inactive"}`,
    },
  };

  function setText(id, value) {
    const target = document.getElementById(id);
    if (target) target.textContent = value;
  }

  function setFormKind(kind) {
    activeKind = kind;
    document.querySelectorAll("[data-admin-tab]").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.adminTab === kind);
    });
    document.querySelectorAll("[data-form-kind]").forEach((section) => {
      const active = section.dataset.formKind === kind;
      section.classList.toggle("hidden", !active);
      section.querySelectorAll("input, textarea, select").forEach((field) => {
        field.disabled = !active;
      });
    });
    form.reset();
    form.elements.recordId.value = "";
    cancelEdit.classList.add("hidden");
    formTitle.textContent = `Add ${settings[kind].label}`;
    showMessage(message, "");
    loadRecords();
  }

  function renderRecords() {
    list.replaceChildren();
    if (!records.length) {
      list.append(makeElement("p", "empty-state", "No records yet. Use the form to add the first one."));
      return;
    }

    records.forEach((record) => {
      const article = makeElement("article", "admin-record");
      const titleText = settings[activeKind].title(record) || "(Untitled)";
      article.append(makeElement("h4", "", titleText.length > 130 ? `${titleText.slice(0, 130)}…` : titleText));
      article.append(makeElement("p", "", settings[activeKind].detail(record)));
      article.append(makeElement("p", "record-id", `ID: ${record._id}`));
      const actions = makeElement("div", "record-actions");
      const edit = makeElement("button", "mini-button", "Edit");
      edit.type = "button";
      edit.addEventListener("click", () => editRecord(record));
      const remove = makeElement("button", "mini-button danger", "Delete");
      remove.type = "button";
      remove.addEventListener("click", () => deleteRecord(record));
      actions.append(edit, remove);
      article.append(actions);
      list.append(article);
    });
  }

  function editRecord(record) {
    form.reset();
    form.elements.recordId.value = record._id;
    const fields = document.querySelector(`[data-form-kind="${activeKind}"]`);
    const set = (name, value) => {
      const field = fields.querySelector(`[name="${name}"]`);
      if (field) field.value = value == null ? "" : value;
    };

    if (activeKind === "questions") {
      set("questionText", record.questionText);
      record.options.forEach((option, index) => set(`option${index}`, option));
      set("correctAnswer", record.correctAnswer);
      set("category", record.category);
      set("difficulty", record.difficulty);
      set("explanation", record.explanation);
    } else if (activeKind === "coding") {
      ["title", "description", "inputFormat", "outputFormat", "constraints", "sampleInput", "sampleOutput", "difficulty", "topic"]
        .forEach((key) => set(key, record[key]));
    } else if (activeKind === "interviews") {
      ["question", "answer", "category", "difficulty", "topic"].forEach((key) => set(key, record[key]));
    } else {
      ["title", "description", "duration"].forEach((key) => set(key, record[key]));
      set("questionIds", record.questionIds.map((id) => String(id)).join(", "));
      form.elements.isActive.checked = record.isActive;
    }

    formTitle.textContent = `Edit ${settings[activeKind].label}`;
    cancelEdit.classList.remove("hidden");
    fields.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  async function deleteRecord(record) {
    if (!window.confirm(`Delete "${settings[activeKind].title(record)}"? This cannot be undone.`)) return;
    try {
      await api(`${settings[activeKind].path}/${record._id}`, { method: "DELETE" });
      showMessage(message, `${settings[activeKind].label} deleted.`, true);
      await loadRecords();
      await loadDashboard();
    } catch (error) {
      showMessage(message, error.message);
    }
  }

  async function loadRecords() {
    list.replaceChildren(makeElement("p", "empty-state", "Loading content…"));
    try {
      const result = await api(settings[activeKind].path);
      records = result.questions || result.problems || result.tests || [];
      renderRecords();
    } catch (error) {
      list.replaceChildren(makeElement("p", "empty-state", error.message));
    }
  }

  async function loadDashboard() {
    const [dashboard, students, attemptData] = await Promise.all([
      api("/admin/dashboard"),
      api("/admin/students"),
      api("/admin/attempts"),
    ]);
    setText("admin-stat-students", dashboard.stats.students);
    setText("admin-stat-questions", dashboard.stats.questions);
    setText("admin-stat-coding", dashboard.stats.codingProblems);
    setText("admin-stat-interviews", dashboard.stats.interviewQuestions);
    setText("admin-stat-tests", dashboard.stats.mockTests);
    setText("admin-stat-attempts", dashboard.stats.attempts);

    const studentBody = document.getElementById("admin-students");
    studentBody.replaceChildren();
    if (!students.students.length) studentBody.append(tableMessageRow(4, "No students registered yet."));
    students.students.slice(0, 20).forEach((student) => {
      const row = document.createElement("tr");
      row.append(makeElement("td", "", student.fullName));
      row.append(makeElement("td", "", student.email));
      row.append(makeElement("td", "", student.department || "—"));
      row.append(makeElement("td", "", formatDate(student.createdAt)));
      studentBody.append(row);
    });

    const attemptBody = document.getElementById("admin-attempts");
    attemptBody.replaceChildren();
    if (!attemptData.attempts.length) attemptBody.append(tableMessageRow(4, "No mock test attempts yet."));
    attemptData.attempts.filter((attempt) => attempt.testId).slice(0, 20).forEach((attempt) => {
      const row = document.createElement("tr");
      row.append(makeElement("td", "", attempt.userId ? attempt.userId.fullName : "Account removed"));
      row.append(makeElement("td", "", attempt.testId ? attempt.testId.title : "Deleted test"));
      row.append(makeElement("td", "", `${attempt.score}/${attempt.totalQuestions}`));
      row.append(makeElement("td", "", formatDate(attempt.submittedAt)));
      attemptBody.append(row);
    });
    if (!attemptBody.children.length) attemptBody.append(tableMessageRow(4, "No mock test attempts yet."));
  }

  function tableMessageRow(columnCount, text) {
    const row = document.createElement("tr");
    const cell = makeElement("td", "", text);
    cell.colSpan = columnCount;
    row.append(cell);
    return row;
  }

  document.querySelectorAll("[data-admin-tab]").forEach((tab) => {
    tab.addEventListener("click", () => setFormKind(tab.dataset.adminTab));
  });
  cancelEdit.addEventListener("click", () => setFormKind(activeKind));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    const recordId = fields.recordId;
    delete fields.recordId;
    let payload = fields;

    if (activeKind === "questions") {
      payload = {
        questionText: fields.questionText,
        options: [fields.option0, fields.option1, fields.option2, fields.option3],
        correctAnswer: Number(fields.correctAnswer),
        category: fields.category,
        difficulty: fields.difficulty,
        explanation: fields.explanation,
      };
    } else if (activeKind === "tests") {
      const questionIds = fields.questionIds.split(",").map((id) => id.trim()).filter(Boolean);
      payload = {
        title: fields.title,
        description: fields.description,
        questionIds,
        totalMarks: questionIds.length,
        duration: Number(fields.duration),
        isActive: form.elements.isActive.checked,
      };
    }

    const saveButton = document.getElementById("admin-save-button");
    saveButton.disabled = true;
    showMessage(message, recordId ? "Updating record…" : "Saving record…");
    try {
      await api(`${settings[activeKind].path}${recordId ? `/${recordId}` : ""}`, {
        method: recordId ? "PUT" : "POST",
        body: payload,
      });
      showMessage(message, `${settings[activeKind].label} ${recordId ? "updated" : "created"}.`, true);
      setFormKind(activeKind);
      await loadDashboard();
    } catch (error) {
      showMessage(message, error.message);
    } finally {
      saveButton.disabled = false;
    }
  });

  setFormKind(activeKind);
  loadDashboard().catch((error) => showMessage(message, error.message));
})();
