const root = document.documentElement;
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

const readStoredTheme = () => {
  try {
    return localStorage.getItem("portfolio-theme");
  } catch {
    return null;
  }
};

const applyTheme = (theme, persist = false) => {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  themeColor.setAttribute("content", theme === "dark" ? "#11130f" : "#f2eee5");
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
  themeToggle.setAttribute("title", `Switch to ${nextTheme} mode`);
  if (persist) {
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {
      // The selected theme still applies when storage is unavailable.
    }
  }
};

applyTheme(root.dataset.theme || (systemTheme.matches ? "dark" : "light"));

themeToggle.addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});

systemTheme.addEventListener("change", (event) => {
  if (!readStoredTheme()) applyTheme(event.matches ? "dark" : "light");
});

const response = await fetch(new URL("../data/portfolio.json", import.meta.url), {
  cache: "no-cache",
});
if (!response.ok) throw new Error(`Unable to load portfolio data (${response.status})`);

const {
  aiPractice,
  profile,
  education,
  publications,
  certifications,
  spiritualJourney,
  awards,
  teamTechnologies,
  experienceTotals,
  communityEngagements,
  contact,
  experiences,
  philosophy,
  practiceAreas,
  projects,
  projectTabs,
  skillEmphasis,
  skillGroups,
  skills,
  testimonials,
  timelineTabs,
} = await response.json();

const projectGrid = document.querySelector("[data-project-grid]");
const projectCount = document.querySelector("[data-project-count]");
const projectTabContainer = document.querySelector("[data-project-tabs]");
const resultCount = document.querySelector("[data-result-count]");
const showAllButton = document.querySelector("[data-show-all]");
const projectSearch = document.querySelector("[data-project-search]");
const timeline = document.querySelector("[data-timeline]");
const timelineTabContainer = document.querySelector("[data-timeline-tabs]");
const philosophyGrid = document.querySelector("[data-philosophy-grid]");
const aiTitle = document.querySelector("[data-ai-title]");
const aiDescription = document.querySelector("[data-ai-description]");
const aiJourney = document.querySelector("[data-ai-journey]");
const skillsCloud = document.querySelector("[data-skills-cloud]");
const skillsCount = document.querySelector("[data-skills-count]");
const communityGrid = document.querySelector("[data-community-grid]");
const practiceGrid = document.querySelector("[data-practice-grid]");
const testimonialGrid = document.querySelector("[data-testimonial-grid]");
const contactDock = document.querySelector("[data-contact-dock]");
const projectDialog = document.querySelector("[data-project-dialog]");
const projectDialogContent = document.querySelector("[data-project-dialog-content]");

let activeProjectFilter = projectTabs[0].id;
let activeTimelineFilter = timelineTabs[0].id;
let showAllProjects = false;
let projectDialogTrigger = null;

const escapeHTML = (value = "") =>
  String(value).replace(
    /[&<>"]/g,
    (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character],
  );

const makeTag = (label) => `<span class="tag">${escapeHTML(label)}</span>`;
const timelineLabels = new Map(timelineTabs.map((tab) => [tab.id, tab.label]));
const experienceById = new Map(experiences.map((experience) => [experience.id, experience]));
const communityEngagementById = new Map(
  communityEngagements.map((engagement) => [engagement.id, engagement]),
);
const engagementById = new Map([...experienceById, ...communityEngagementById]);

const makeEngagementLink = (engagement) => `
  <a class="relationship-link" href="#engagement-${escapeHTML(engagement.id)}"
    data-engagement-link="${escapeHTML(engagement.id)}">
    ${escapeHTML(engagement.organization)} · ${escapeHTML(engagement.role)}
  </a>`;

const makeProjectLink = (project) => `
  <button class="relationship-link relationship-link--action" type="button"
    aria-haspopup="dialog" aria-controls="work-file-dialog"
    data-project-modal="${escapeHTML(project.id)}">
    <span>${escapeHTML(project.title)}</span>
    <span class="relationship-link__hint" aria-hidden="true">View →</span>
  </button>`;

function renderRelationships(label, links) {
  if (!links.length) return "";
  return `
    <div class="relationship-list">
      <span class="relationship-list__label">${escapeHTML(label)}</span>
      <div>${links.join("")}</div>
    </div>`;
}

function renderTabs() {
  projectTabContainer.innerHTML = projectTabs
    .map(
      (tab, index) => `
        <button class="filter-button ${index === 0 ? "is-active" : ""}" type="button"
          aria-pressed="${index === 0}" data-project-filter="${escapeHTML(tab.id)}">
          ${escapeHTML(tab.label)}
        </button>`,
    )
    .join("");

  timelineTabContainer.innerHTML = timelineTabs
    .map(
      (tab, index) => `
        <button class="timeline-filter ${index === 0 ? "is-active" : ""}" type="button"
          aria-pressed="${index === 0}" data-timeline-filter="${escapeHTML(tab.id)}">
          ${tab.color ? `<i data-color="${escapeHTML(tab.color)}" aria-hidden="true"></i>` : ""}${escapeHTML(tab.label)}
        </button>`,
    )
    .join("");
}

function renderProjects() {
  const query = projectSearch.value.trim().toLowerCase();
  const filtered = projects.filter((project) => {
    const inTab = activeProjectFilter === "all" || project.tabs.includes(activeProjectFilter);
    const searchable = [project.client, project.title, project.description, project.role, project.period, project.intermediary, ...(project.stack || [])]
      .join(" ")
      .toLowerCase();
    return inTab && (!query || searchable.includes(query));
  });

  const visible = showAllProjects || query || activeProjectFilter !== "all" ? filtered : filtered.slice(0, 8);
  projectGrid.innerHTML = visible
    .map((project, index) => {
      const relatedEngagements = project.engagementIds.map((id) => engagementById.get(id)).filter(Boolean);
      const title = project.url
        ? `<a href="${escapeHTML(project.url)}" target="_blank" rel="noreferrer">${escapeHTML(project.title)}<span aria-hidden="true"> ↗</span></a>`
        : escapeHTML(project.title);
      return `
        <article id="work-${escapeHTML(project.id)}" class="project-card reveal ${index === 0 && activeProjectFilter === "all" ? "project-card--feature" : ""}">
          <div class="project-card__meta">
            <span>${escapeHTML(project.period)}</span>
            <span>${escapeHTML(project.role || "Engagement")}</span>
          </div>
          <p class="project-card__client">${escapeHTML(project.client)}</p>
          <h3>${title}</h3>
          <p>${escapeHTML(project.description)}</p>
          ${project.intermediary ? `<p class="project-intermediary">Via ${escapeHTML(project.intermediary)}</p>` : ""}
          ${renderRelationships("Engagements", relatedEngagements.map(makeEngagementLink))}
          ${project.stack?.length ? `<div class="tag-list">${project.stack.map(makeTag).join("")}</div>` : ""}
        </article>`;
    })
    .join("");

  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "record" : "records"}`;
  showAllButton.hidden = filtered.length <= 8 || query || activeProjectFilter !== "all";
  showAllButton.textContent = showAllProjects ? "Show selected files" : `Open the full archive (${projects.length})`;
  observeReveals();
}

function renderTimeline() {
  const filtered = experiences.filter(
    (experience) => activeTimelineFilter === "all" || experience.tabs.includes(activeTimelineFilter),
  );

  const renderEntry = (experience, placement = "") => {
      const primaryTrack = experience.tabs[0];
      const tabLabel = experience.tabs.map((tab) => timelineLabels.get(tab) || tab).join(" · ");
      const relatedProjects = projects.filter((project) => project.engagementIds.includes(experience.id));
      const workFileClass = relatedProjects.length ? "has-work-files" : "";
      return `
        <article id="engagement-${escapeHTML(experience.id)}" class="timeline-entry reveal" data-track="${escapeHTML(primaryTrack)}" ${placement ? `style="${placement}"` : ""}>
          <div class="timeline-entry__period">${escapeHTML(experience.period)}</div>
          <div class="timeline-entry__marker" aria-hidden="true"></div>
          <div class="timeline-entry__card ${workFileClass}">
            <div class="timeline-entry__main">
              <div class="timeline-entry__topline">
                <span class="track-label">${escapeHTML(tabLabel)}</span>
              </div>
              <h3>${escapeHTML(experience.role)}</h3>
              <p class="timeline-entry__organization">${escapeHTML(experience.organization)}</p>
              ${experience.detail ? `<p class="timeline-entry__detail">${escapeHTML(experience.detail)}</p>` : ""}
              ${experience.description ? `<p>${escapeHTML(experience.description)}</p>` : ""}
              ${experience.deliveries ? `<details class="delivery-details"><summary>Client projects (${experience.deliveries.length})</summary><ul>${experience.deliveries.map((delivery) => `<li>${escapeHTML(delivery)}</li>`).join("")}</ul></details>` : ""}
              <div class="tag-list">${experience.tags.map(makeTag).join("")}</div>
            </div>
            ${renderRelationships("Work files", relatedProjects.map(makeProjectLink))}
          </div>
        </article>`;
  };

  const dateValue = (value, end = false) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year, month - 1, day || (end ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 1));
  };
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const ranges = filtered.map((item) => ({
    item,
    start: dateValue(item.startDate),
    end: item.endDate ? dateValue(item.endDate, true) : today,
  })).sort((a, b) => b.end - a.end || b.start - a.start);
  const groups = [];
  for (const range of ranges) {
    const group = groups.at(-1);
    if (group && range.end >= group.start) {
      group.ranges.push(range);
      group.start = Math.min(group.start, range.start);
    } else {
      groups.push({ start: range.start, ranges: [range] });
    }
  }

  const freelanceParent = filtered.find((item) => item.id === "independent-2025");
  const freelanceClientIds = new Set([
    "dream-vision-freelance",
    "rance-consultant",
    "joule-fractional-cto",
    "joule-consultant",
    "cctech-software-consultant",
  ]);
  const freelanceClients = freelanceParent
    ? ranges.filter(({ item }) => freelanceClientIds.has(item.id))
      .sort((a, b) => b.start - a.start || b.end - a.end)
      .map(({ item }) => item)
    : [];
  const shahuParent = filtered.find((item) => item.id === "shahu-assistant-professor");
  const lienIds = new Set(["iit-madras-research-scholar", "icsr-iit-madras-project-officer"]);
  const lienRoles = shahuParent
    ? ranges.filter(({ item }) => lienIds.has(item.id))
      .sort((a, b) => b.start - a.start)
      .map(({ item }) => item)
    : [];
  const groupedIds = new Set([...freelanceClients, ...lienRoles].map((item) => item.id));
  const timelineGroups = groups.map(({ ranges: members }) => ({
    ranges: members.filter(({ item }) => !groupedIds.has(item.id)),
  })).filter(({ ranges: members }) => members.length);

  const renderTimelineItem = (item, placement = "") => {
    const entry = renderEntry(item, placement);
    const children = item.id === freelanceParent?.id ? freelanceClients
      : item.id === shahuParent?.id ? lienRoles : [];
    if (!children.length) return entry;
    const label = item.id === shahuParent?.id ? "On lien" : "Client engagements";
    const cards = children.map((child) => renderEntry(child)).join("");
    return entry.replace(
      "</article>",
      `<div class="freelance-engagements"><p class="freelance-engagements__label">${label}</p>${cards}</div></article>`,
    );
  };

  timeline.innerHTML = timelineGroups.map(({ ranges: members }) => {
    if (members.length === 1) return renderTimelineItem(members[0].item);
    const boundaries = [...new Set(members.flatMap(({ start, end }) => [end + 86400000, start]))].sort((a, b) => b - a);
    const laneEnds = [];
    const entries = members.map(({ item, start, end }) => {
      let lane = laneEnds.findIndex((nextStart) => nextStart > end);
      if (lane < 0) lane = laneEnds.length;
      laneEnds[lane] = start;
      const rowStart = boundaries.indexOf(end + 86400000) + 1;
      const rowEnd = boundaries.indexOf(start) + 1;
      return renderTimelineItem(item, `--lane:${lane + 1};--row:${rowStart} / ${rowEnd}`);
    });
    return `<div class="timeline-overlap" style="--lanes:${laneEnds.length};--rows:${boundaries.length - 1}">${entries.join("")}</div>`;
  }).join("");
  observeReveals();
}

function formatCommunityDate(value) {
  if (!value) return "";
  const [year, month = 1] = value.split("-").map(Number);
  if (!year) return value;
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(year, month - 1, 1));
}

function getCommunityPeriod(engagement) {
  if (engagement.periodLabel) return engagement.periodLabel;
  const start = formatCommunityDate(engagement.startDate);
  const end = formatCommunityDate(engagement.endDate);
  if (start && end) return `${start} — ${end}`;
  if (start) return `${start} — Present`;
  if (end) return `Until ${end}`;
  return "Dates to add";
}

function renderCommunityEngagements() {
  communityGrid.innerHTML = communityEngagements
    .map((engagement) => {
      const relatedProjects = projects.filter((project) => project.engagementIds.includes(engagement.id));
      const organization = engagement.url
        ? `<a href="${escapeHTML(engagement.url)}" target="_blank" rel="noreferrer">${escapeHTML(engagement.organization)}<span aria-hidden="true"> ↗</span></a>`
        : escapeHTML(engagement.organization);
      return `
        <article id="engagement-${escapeHTML(engagement.id)}" class="community-card reveal">
          <p class="community-card__period">${escapeHTML(getCommunityPeriod(engagement))}</p>
          <h3 class="community-card__role">${escapeHTML(engagement.role)}</h3>
          <p class="community-card__organization">${organization}</p>
          <p>${escapeHTML(engagement.description)}</p>
          ${renderRelationships("Work files", relatedProjects.map(makeProjectLink))}
        </article>`;
    })
    .join("");
  observeReveals();
}

function renderPhilosophy() {
  philosophyGrid.innerHTML = philosophy
    .map(
      (item) => `
        <article class="philosophy-card reveal">
          <span>${escapeHTML(item.number)}</span>
          <div><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description)}</p></div>
        </article>`,
    )
    .join("");
}

function renderAIPractice() {
  aiTitle.textContent = aiPractice.title;
  aiDescription.textContent = aiPractice.description;
  aiJourney.innerHTML = aiPractice.journey
    .map(
      (item) => `
        <li class="ai-journey__item reveal">
          <span class="ai-journey__number">${escapeHTML(item.number)}</span>
          <p class="ai-journey__phase">${escapeHTML(item.phase)}</p>
          <h3>${escapeHTML(item.tool)}</h3>
          <p>${escapeHTML(item.description)}</p>
        </li>`,
    )
    .join("");
}

function renderSkills() {
  skillsCount.textContent = skills.length;
  const assigned = new Set(skillGroups.flatMap((group) => group.skills || []));
  skillsCloud.innerHTML = skillGroups.map((group) => {
    const groupSkills = group.skills || skills.filter((skill) => !assigned.has(skill));
    const items = groupSkills
    .map((skill) => {
      const emphasisClasses = [
        skillEmphasis.highlight.includes(skill) ? "skills-cloud__item--highlight" : "",
        skillEmphasis.border.includes(skill) ? "skills-cloud__item--border" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<li class="${emphasisClasses}">${escapeHTML(skill)}</li>`;
    })
    .join("");
    return `<li class="skill-group"><h4>${escapeHTML(group.title)}</h4><p>${escapeHTML(group.description)}</p><ul class="skills-cloud">${items}</ul></li>`;
  }).join("");
}

function renderPracticeAreas() {
  practiceGrid.innerHTML = practiceAreas
    .map(
      (area) => `
        <article class="practice-card reveal">
          <span class="practice-card__number">${escapeHTML(area.number)}</span>
          <p class="practice-card__subtitle">${escapeHTML(area.subtitle)}</p>
          <h3>${escapeHTML(area.title)}</h3>
          <p>${escapeHTML(area.description)}</p>
          <div class="tag-list">${area.skills.map(makeTag).join("")}</div>
        </article>`,
    )
    .join("");
}

function renderTestimonials() {
  testimonialGrid.innerHTML = testimonials
    .map(
      (item) => `
        <figure class="quote-card reveal">
          <blockquote>“${escapeHTML(item.quote)}”</blockquote>
          <figcaption><strong>${escapeHTML(item.person)}</strong><span>${escapeHTML(item.context)}</span>${item.url ? `<a href="${escapeHTML(item.url)}" target="_blank" rel="noreferrer">${escapeHTML(item.source)}</a>` : item.source ? `<span>${escapeHTML(item.source)}</span>` : ""}</figcaption>
        </figure>`,
    )
    .join("") +
    `<a class="quote-card quote-card--link reveal" href="https://www.linkedin.com/in/shrikantshet/details/recommendations/" target="_blank" rel="noreferrer">View more recommendations on LinkedIn</a>`;
}

function renderProfile() {
  document.querySelector("[data-profile-headline]").textContent = profile.headline;
  document.querySelector("[data-profile-summary]").textContent = profile.summary;
  document.querySelector("[data-experience-total]").textContent =
    `About 13 years of career experience, as of ${formatCommunityDate(experienceTotals.asOf)}. Concurrent roles are counted once.`;
}

function renderFoundations() {
  const record = (item) => `<li><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML([item.organization, item.period].filter(Boolean).join(" · "))}</p>${item.description ? `<p>${escapeHTML(item.description)}</p>` : ""}</li>`;
  document.querySelector("[data-education]").innerHTML = `<span>Education</span><h3>Qualifications and continuing learning</h3><ul class="foundation-records">${education.map(record).join("")}</ul>`;
  document.querySelector("[data-foundations]").innerHTML = `
    <article class="foundation-card reveal"><span>Research</span><h3>Two journal papers and one conference</h3><ul class="foundation-records foundation-records--columns">${publications.map((item) => `<li><strong>${item.url ? `<a href="${escapeHTML(item.url)}" target="_blank" rel="noreferrer">${escapeHTML(item.title)} ↗</a>` : escapeHTML(item.title)}</strong><p>${escapeHTML(item.authors)}</p><p>${escapeHTML(item.venue)} · ${escapeHTML(formatCommunityDate(item.date))} · ${escapeHTML(item.type)}</p></li>`).join("")}</ul></article>
    <article class="foundation-card reveal"><span>Recognition</span><h3>Awards and reviewing</h3><ul class="foundation-records foundation-records--columns">${awards.map(record).join("")}</ul></article>
    <article class="foundation-card reveal"><span>Delivery leadership</span><h3>Technologies used by teams I managed at Intellection</h3><p>In addition to the personal skills listed above, the Intellection delivery portfolio included these team technologies.</p><div class="tag-list">${teamTechnologies.map(makeTag).join("")}</div></article>
    <article class="foundation-card reveal"><span>Continuing development</span><h3>Courses and certifications</h3><ul class="foundation-records foundation-records--columns">${certifications.map(record).join("")}</ul><a class="text-link" href="https://www.linkedin.com/in/shrikantshet/details/certifications/" target="_blank" rel="noreferrer">View credentials on LinkedIn ↗</a></article>`;
}

function renderSpiritualJourney() {
  document.querySelector("[data-spiritual-journey]").innerHTML = `
    ${spiritualJourney.practices.map((item) => `<article class="spiritual-practice"><span class="spiritual-practice__label">${escapeHTML(item.label)}</span><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description)}</p>${item.years ? `<div class="spiritual-practice__years" aria-label="Completion years">${item.years.map((year) => `<span>${escapeHTML(year)}</span>`).join("")}</div>` : ""}</article>`).join("")}`;
}

function renderContactDock() {
  const emailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contact.email)}`;
  const whatsappMessage = encodeURIComponent(contact.whatsappMessage);
  const phoneLabel = `Call Shrikant at ${contact.phoneDisplay}`;

  contactDock.innerHTML = `
    <a class="contact-dock__link contact-dock__link--email"
      href="${escapeHTML(emailComposeUrl)}"
      target="_blank" rel="noreferrer"
      aria-label="Email Shrikant" title="Email Shrikant">
      <span class="contact-dock__icon" aria-hidden="true">✉</span>
      <span class="contact-dock__label" aria-hidden="true">Email</span>
    </a>
    <a class="contact-dock__link contact-dock__link--call"
      href="tel:${escapeHTML(contact.phoneHref)}"
      aria-label="${escapeHTML(phoneLabel)}" title="${escapeHTML(phoneLabel)}">
      <span class="contact-dock__icon" aria-hidden="true">☎</span>
      <span class="contact-dock__label" aria-hidden="true">Call</span>
    </a>
    <a class="contact-dock__link contact-dock__link--whatsapp"
      href="https://wa.me/${escapeHTML(contact.whatsappNumber)}?text=${whatsappMessage}"
      target="_blank" rel="noreferrer"
      aria-label="Message Shrikant on WhatsApp" title="Message Shrikant on WhatsApp">
      <span class="contact-dock__icon contact-dock__icon--whatsapp" aria-hidden="true">
        <img src="./images/whatsapp.svg" alt="" width="24" height="24" />
      </span>
      <span class="contact-dock__label" aria-hidden="true">WhatsApp</span>
    </a>`;
}

renderTabs();

document.querySelectorAll("[data-project-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeProjectFilter = button.dataset.projectFilter;
    showAllProjects = true;
    document.querySelectorAll("[data-project-filter]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    renderProjects();
  });
});

document.querySelectorAll("[data-timeline-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeTimelineFilter = button.dataset.timelineFilter;
    document.querySelectorAll("[data-timeline-filter]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    renderTimeline();
  });
});

function syncFilterButtons(selector, activeValue, dataKey) {
  document.querySelectorAll(selector).forEach((button) => {
    const active = button.dataset[dataKey] === activeValue;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function scrollToLinkedCard(id) {
  requestAnimationFrame(() => {
    const card = document.getElementById(id);
    if (!card) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    card.classList.add("is-linked-target");
    card.scrollIntoView({ behavior, block: "center" });
    window.setTimeout(() => card.classList.remove("is-linked-target"), 1800);
  });
}

function closeProjectDialog() {
  if (projectDialog.open) projectDialog.close();
}

function openProjectDialog(projectId, trigger) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return;

  projectDialogTrigger = trigger;
  const relatedEngagements = project.engagementIds.map((id) => engagementById.get(id)).filter(Boolean);
  const projectAction = project.url
    ? `
      <a class="button button--primary" href="${escapeHTML(project.url)}" target="_blank" rel="noreferrer">
        Visit project <span aria-hidden="true">↗</span>
      </a>`
    : '<p class="project-modal__availability">Portfolio record · no external link</p>';

  projectDialogContent.innerHTML = `
    <button class="project-modal__close" type="button" aria-label="Close work file" data-project-modal-close>×</button>
    <div class="project-modal__meta">
      <span>${escapeHTML(project.period)}</span>
      <span>${escapeHTML(project.role || "Engagement")}</span>
    </div>
    <p class="project-modal__client">${escapeHTML(project.client)}</p>
    <h2 id="project-dialog-title">${escapeHTML(project.title)}</h2>
    ${project.intermediary ? `<p class="project-intermediary">Via ${escapeHTML(project.intermediary)}</p>` : ""}
    <p class="project-modal__description">${escapeHTML(project.description)}</p>
    ${
      relatedEngagements.length
        ? `
          <div class="project-modal__engagements">
            <span>Related engagements</span>
            <p>${relatedEngagements
              .map((engagement) => `${escapeHTML(engagement.role)} · ${escapeHTML(engagement.organization)}`)
              .join("<br />")}</p>
          </div>`
        : ""
    }
    ${project.stack?.length ? `<div class="tag-list">${project.stack.map(makeTag).join("")}</div>` : ""}
    <div class="project-modal__actions">
      ${projectAction}
      <button class="button button--quiet" type="button" data-project-modal-close>Close</button>
    </div>`;

  if (typeof projectDialog.showModal === "function") {
    projectDialog.showModal();
  } else {
    projectDialog.setAttribute("open", "");
  }
  document.body.classList.add("is-modal-open");
  projectDialog.querySelector("[data-project-modal-close]").focus();
}

document.addEventListener("click", (event) => {
  const projectModalLink = event.target.closest("[data-project-modal]");
  if (projectModalLink) {
    openProjectDialog(projectModalLink.dataset.projectModal, projectModalLink);
    return;
  }

  if (event.target.closest("[data-project-modal-close]")) {
    closeProjectDialog();
    return;
  }

  const engagementLink = event.target.closest("[data-engagement-link]");
  if (engagementLink) {
    event.preventDefault();
    const engagementId = engagementLink.dataset.engagementLink;
    if (experienceById.has(engagementId)) {
      activeTimelineFilter = "all";
      syncFilterButtons("[data-timeline-filter]", "all", "timelineFilter");
      renderTimeline();
    }
    scrollToLinkedCard(`engagement-${engagementId}`);
    return;
  }

});

projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) closeProjectDialog();
});

projectDialog.addEventListener("close", () => {
  document.body.classList.remove("is-modal-open");
  projectDialogTrigger?.focus();
  projectDialogTrigger = null;
});

projectSearch.addEventListener("input", renderProjects);
showAllButton.addEventListener("click", () => {
  showAllProjects = !showAllProjects;
  renderProjects();
  if (!showAllProjects) {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.querySelector("#work").scrollIntoView({ behavior });
  }
});

const menuButton = document.querySelector("[data-menu-button]");
const navigation = document.querySelector("[data-navigation]");

menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!open));
  navigation.classList.toggle("is-open", !open);
});

navigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  });
});

let revealObserver;
function observeReveals() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
    return;
  }
  revealObserver ||= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8%", threshold: 0.08 },
  );
  document.querySelectorAll(".reveal:not(.is-visible)").forEach((element) => revealObserver.observe(element));
}

projectCount.textContent = projects.length;
document.querySelector("[data-current-year]").textContent = new Date().getFullYear();
renderProjects();
renderTimeline();
renderPhilosophy();
renderAIPractice();
renderSkills();
renderCommunityEngagements();
renderPracticeAreas();
renderTestimonials();
renderContactDock();
renderProfile();
renderFoundations();
renderSpiritualJourney();
observeReveals();
