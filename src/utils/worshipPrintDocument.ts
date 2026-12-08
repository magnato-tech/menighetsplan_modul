import type { Assignment, Gathering, Group, Task, VolunteerRole } from "../types";
import { formatNorwegianDateTime } from "./dates";
import { locationOf } from "./gatherings";
import { isInGroup } from "./groups";
import type { SharedRunSheetRow } from "./runSheet";
import { gatheringMultiTasks, groupByWorshipSection } from "./worshipPlan";

const NOT_IN_PROGRAMME = Number.MAX_SAFE_INTEGER;

export interface WorshipPrintInput {
  churchName?: string;
  gathering: Gathering;
  tasks: readonly Task[];
  assignments: readonly Assignment[];
  groups: readonly Group[];
  volunteerRoles: readonly VolunteerRole[];
  runSheetRows: readonly SharedRunSheetRow[];
  resolveName: (personId: string) => string | undefined;
  options: {
    confirmedOnly: boolean;
    includeRunSheet: boolean;
  };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function orderTasksForGathering(gathering: Gathering, tasks: readonly Task[]): Task[] {
  const programmeIndex = new Map<string, number>();
  (gathering.programSchedule ?? []).forEach((item, index) => {
    if (item.taskId && !programmeIndex.has(item.taskId)) programmeIndex.set(item.taskId, index);
  });
  return tasks
    .filter((task) => task.gatheringId === gathering.id && task.status !== "cancelled")
    .sort((a, b) => (programmeIndex.get(a.id) ?? NOT_IN_PROGRAMME) - (programmeIndex.get(b.id) ?? NOT_IN_PROGRAMME));
}

function renderRunSheetSection(rows: readonly SharedRunSheetRow[]): string {
  if (rows.length === 0) {
    return `<section class="section"><h2>Kjøreplan</h2><p class="muted">Ingen kjøreplan er lagt inn ennå.</p></section>`;
  }

  const body = rows
    .map((row) => {
      const metaParts: string[] = [];
      if (row.roleTitle) metaParts.push(escapeHtml(row.roleTitle));
      if (row.groupName) metaParts.push(escapeHtml(row.groupName));
      if (row.meetAt) metaParts.push(`Oppmøte ${escapeHtml(row.meetAt)}`);

      const descriptionHtml = row.description?.trim()
        ? `<div class="desc">${escapeHtml(row.description.trim())}</div>`
        : "";
      const metaHtml = metaParts.length > 0 ? `<div class="meta">${metaParts.join(" · ")}</div>` : "";
      const responsibleHtml =
        row.names.length > 0
          ? escapeHtml(row.names.join(", "))
          : row.roleTitle || row.groupName
          ? `<span class="empty">Ledig</span>`
          : `<span class="muted">—</span>`;

      return `<tr>
        <td class="col-time">${escapeHtml(row.time || "–")}</td>
        <td><div class="item-title">${escapeHtml(row.title)}</div>${metaHtml}${descriptionHtml}</td>
        <td class="col-who">${responsibleHtml}</td>
      </tr>`;
    })
    .join("");

  return `<section class="section">
    <h2>Kjøreplan</h2>
    <table class="sheet-table">
      <thead>
        <tr>
          <th class="col-time">Tid</th>
          <th>Punkt</th>
          <th class="col-who">Ansvarlig</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
    </table>
  </section>`;
}

function renderStaffingSection(input: WorshipPrintInput): string {
  const { gathering, tasks, assignments, groups, volunteerRoles, resolveName, options } = input;
  const rolesById = new Map(volunteerRoles.map((r) => [r.id, r.name]));
  const groupsById = new Map(groups.map((g) => [g.id, g]));
  const orderedTasks = orderTasksForGathering(gathering, tasks);

  const prepared = orderedTasks.map((task) => ({
    task,
    roleLabel: (task.volunteerRoleId && rolesById.get(task.volunteerRoleId)) || task.title,
    taskGroup: task.groupId ? groupsById.get(task.groupId) : undefined,
  }));

  const sections = groupByWorshipSection(prepared, (item) => item.roleLabel);
  if (sections.length === 0) {
    return `<section class="section"><h2>Bemanning</h2><p class="muted">Ingen oppgaver registrert for denne samlingen.</p></section>`;
  }

  const multiTasks = gatheringMultiTasks(orderedTasks, assignments, volunteerRoles, resolveName, {
    confirmedOnly: options.confirmedOnly,
  });

  const groupsHtml = sections
    .map((section) => {
      const rowsHtml = section.items
        .map(({ task, roleLabel, taskGroup }) => {
          const matching = assignments.filter((a) => {
            if (a.taskId !== task.id) return false;
            return options.confirmedOnly
              ? a.response === "confirmed"
              : a.response === "confirmed" || a.response === "pending";
          });

          const peopleHtml =
            matching.length === 0
              ? `<span class="empty">Ledig</span>`
              : matching
                  .map((assignment) => {
                    const name = resolveName(assignment.personId) || assignment.personName || "Ukjent";
                    const count = multiTasks.countOf.get(assignment.personId) ?? 1;
                    const countBadge = count >= 2 ? `<span class="badge badge-multi">${count}×</span>` : "";
                    const pendingBadge =
                      !options.confirmedOnly && assignment.response === "pending"
                        ? `<span class="badge badge-pending">Forespurt</span>`
                        : "";
                    const substituteBadge =
                      !options.confirmedOnly && taskGroup && !isInGroup(taskGroup, assignment.personId)
                        ? `<span class="badge badge-sub">Vikar</span>`
                        : "";

                    return `<span class="person-pill${count >= 2 ? " is-multi" : ""}">${escapeHtml(name)}${countBadge}${pendingBadge}${substituteBadge}</span>`;
                  })
                  .join(" ");

          return `<tr>
            <td class="col-role">${escapeHtml(roleLabel)}</td>
            <td>${peopleHtml}</td>
          </tr>`;
        })
        .join("");

      return `<div class="staff-group">
        <h3>${escapeHtml(section.title)}</h3>
        <table class="staff-table">
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
    })
    .join("");

  return `<section class="section">
    <h2>Bemanning</h2>
    ${groupsHtml}
  </section>`;
}

/**
 * Builds a standalone A4 HTML document containing the gathering header, optional Kjøreplan,
 * and grouped Bemanning ready for browser print or "Lagre som PDF".
 */
export function buildWorshipPrintHtml(input: WorshipPrintInput): string {
  const { churchName, gathering, options } = input;
  const dateLabel = formatNorwegianDateTime(gathering.startsAt);
  const locationLabel = locationOf(gathering);
  const titleText = gathering.title || "Gudstjeneste";
  const churchHeader = churchName?.trim() ? `<div class="eyebrow">${escapeHtml(churchName.trim())}</div>` : "";
  const cancelledBadge = gathering.cancelled ? `<span class="badge badge-cancelled">Avlyst</span>` : "";
  const themeParts = [
    gathering.theme?.trim() ? `Tema: ${escapeHtml(gathering.theme.trim())}` : "",
    gathering.bibleText?.trim() ? `Tekst: ${escapeHtml(gathering.bibleText.trim())}` : "",
  ].filter(Boolean);
  const subtitleHtml = themeParts.length > 0 ? `<p class="doc-desc">${themeParts.join(" · ")}</p>` : "";

  const runSheetHtml = options.includeRunSheet ? renderRunSheetSection(input.runSheetRows) : "";
  const staffingHtml = renderStaffingSection(input);

  return `<!DOCTYPE html>
<html lang="nb">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(titleText)} – ${escapeHtml(dateLabel)}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      color: #0f172a;
      background: #ffffff;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      font-size: 10.5pt;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .eyebrow {
      font-size: 8.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #475569;
      margin-bottom: 2px;
    }
    h1 {
      margin: 0;
      font-size: 18pt;
      line-height: 1.2;
      color: #0f172a;
    }
    .doc-meta {
      margin-top: 4px;
      font-size: 10pt;
      color: #334155;
      font-weight: 500;
    }
    .doc-desc {
      margin: 6px 0 0;
      font-size: 9.5pt;
      color: #475569;
    }
    .section {
      margin-top: 16px;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 12.5pt;
      font-weight: 700;
      color: #0f172a;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
    }
    h3 {
      margin: 10px 0 4px;
      font-size: 9pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #475569;
    }
    .staff-group {
      break-inside: avoid;
      margin-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      text-align: left;
      vertical-align: top;
      padding: 5px 6px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 9.5pt;
    }
    th {
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #475569;
      background: #f8fafc;
      font-weight: 700;
    }
    tr {
      break-inside: avoid;
    }
    .col-time {
      width: 58px;
      font-weight: 700;
      white-space: nowrap;
      color: #0f172a;
    }
    .col-who {
      width: 165px;
    }
    .col-role {
      width: 155px;
      color: #475569;
      font-weight: 600;
    }
    .item-title {
      font-weight: 600;
      color: #0f172a;
    }
    .meta {
      font-size: 8.5pt;
      color: #64748b;
      margin-top: 1px;
    }
    .desc {
      font-size: 8.5pt;
      color: #475569;
      margin-top: 2px;
    }
    .muted {
      color: #64748b;
      font-size: 9.5pt;
    }
    .empty {
      color: #b45309;
      font-style: italic;
    }
    .person-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 1px 7px;
      margin: 1px 4px 1px 0;
      font-size: 9pt;
      font-weight: 600;
      color: #0f172a;
    }
    .person-pill.is-multi {
      background: #fffbeb;
      border-color: #fcd34d;
      color: #78350f;
    }
    .badge {
      display: inline-block;
      font-size: 7.5pt;
      font-weight: 700;
      border-radius: 999px;
      padding: 0 5px;
      line-height: 1.45;
    }
    .badge-multi {
      background: #fde68a;
      color: #78350f;
    }
    .badge-pending {
      background: #fef3c7;
      color: #92400e;
    }
    .badge-sub {
      background: #e2e8f0;
      color: #334155;
    }
    .badge-cancelled {
      background: #fee2e2;
      color: #991b1b;
      vertical-align: middle;
      margin-left: 6px;
    }
  </style>
</head>
<body>
  <header class="doc-header">
    ${churchHeader}
    <h1>${escapeHtml(titleText)}${cancelledBadge}</h1>
    <div class="doc-meta">${escapeHtml(dateLabel)} · ${escapeHtml(locationLabel)}</div>
    ${subtitleHtml}
  </header>
  ${runSheetHtml}
  ${staffingHtml}
</body>
</html>`;
}

/**
 * Renders an HTML document inside an off-screen iframe and triggers the browser's
 * print dialog (allowing physical printing or "Lagre som PDF" without popup blockers).
 */
export function printHtmlDocument(html: string): boolean {
  if (typeof document === "undefined") return false;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return false;
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    iframe.remove();
  };

  doc.open();
  doc.write(html);
  doc.close();

  win.addEventListener("afterprint", cleanup, { once: true });
  // Fallback cleanup if a browser omits afterprint on cancel
  setTimeout(cleanup, 60_000);

  win.focus();
  win.print();
  return true;
}
