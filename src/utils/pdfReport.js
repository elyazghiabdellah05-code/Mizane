// Construction du rapport PDF (page HTML) : profil + repas par jour.
// Fonctions pures : testées sans ouvrir de PDF.

import { MEAL_LABELS } from '../constants/meals';
import { toDateKey, addDaysToKey, formatDateFr, formatMonthDayFr } from './nutrition';
import { computeStats } from './mealMath';

export const REPORT_PERIODS = [
  { key: '7', label: '7 jours', days: 7 },
  { key: '30', label: '30 jours', days: 30 },
  { key: 'all', label: 'Tout', days: null },
];

const round1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
const int = (v) => Math.round(Number(v) || 0);

// Les noms de produits viennent d'Internet ou de la saisie : on neutralise le HTML.
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function periodRange(periodKey, now = new Date()) {
  const period = REPORT_PERIODS.find((p) => p.key === periodKey) || REPORT_PERIODS[0];
  const to = toDateKey(now);
  const from = period.days ? addDaysToKey(to, -(period.days - 1)) : null;
  return { from, to, label: period.label };
}

export function selectMeals(meals = [], periodKey = '7', now = new Date()) {
  const { from, to } = periodRange(periodKey, now);
  return meals.filter((m) => {
    const key = toDateKey(m.loggedAt);
    return key <= to && (from === null || key >= from);
  });
}

function sumMeals(list) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  list.forEach((m) => {
    const n = m.nutrients || {};
    t.kcal += Number(n.kcal) || 0;
    t.protein += Number(n.protein) || 0;
    t.carbs += Number(n.carbs) || 0;
    t.fat += Number(n.fat) || 0;
  });
  return t;
}

// Jours triés du plus ancien au plus récent ; repas triés par heure.
export function groupByDay(meals = []) {
  const map = new Map();
  meals.forEach((m) => {
    const key = toDateKey(m.loggedAt);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(m);
  });
  return [...map.keys()]
    .sort()
    .map((dateKey) => {
      const list = map.get(dateKey).slice().sort((a, b) => String(a.loggedAt).localeCompare(String(b.loggedAt)));
      return { dateKey, meals: list, ...sumMeals(list) };
    });
}

function timeLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const CSS = `
  @page { margin: 18mm 14mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #1B2A22; font-size: 11px; }
  h1 { font-family: Georgia, serif; font-size: 24px; margin: 0; color: #2F6B4F; }
  h2 { font-family: Georgia, serif; font-size: 15px; margin: 22px 0 6px; border-bottom: 2px solid #2F6B4F; padding-bottom: 3px; }
  h3 { font-size: 12px; margin: 14px 0 4px; }
  .muted { color: #5B665E; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
  th, td { text-align: left; padding: 4px 5px; border-bottom: 1px solid #D6D1C2; }
  th { font-size: 10px; color: #5B665E; text-transform: uppercase; letter-spacing: .4px; }
  td.n, th.n { text-align: right; }
  tr.total td { font-weight: bold; border-top: 1.5px solid #1B2A22; border-bottom: none; }
  .day { page-break-inside: avoid; }
  .day table { table-layout: fixed; }
  .day th:nth-child(1) { width: 11%; } .day th:nth-child(2) { width: 18%; } .day th:nth-child(4) { width: 8%; }
  .day th:nth-child(n+5) { width: 9%; }
  .box { display: inline-block; margin: 0 14px 6px 0; }
  .box b { font-size: 15px; display: block; }
  footer { margin-top: 24px; font-size: 9px; color: #5B665E; }
`;

export function buildReportHtml({ user, goal, weightGoal, weightLog = [], meals = [], period = '7', now = new Date() }) {
  const selected = selectMeals(meals, period, now);
  const days = groupByDay(selected);
  const range = periodRange(period, now);
  const stats = computeStats(days, goal?.kcal ?? 0);
  const lastWeight = weightLog.length ? weightLog[weightLog.length - 1] : null;
  const recentWeights = weightLog.slice(-5);

  const rangeText = range.from
    ? `${formatMonthDayFr(range.from)} – ${formatMonthDayFr(range.to)} (${escapeHtml(range.label)})`
    : `Toutes les données jusqu’au ${formatMonthDayFr(range.to)}`;

  const dayBlocks = days
    .map((d) => {
      const rows = d.meals
        .map((m) => {
          const n = m.nutrients || {};
          return `<tr>
            <td>${escapeHtml(timeLabel(m.loggedAt))}</td>
            <td>${escapeHtml(MEAL_LABELS[m.mealType] || m.mealType || '')}</td>
            <td>${escapeHtml(m.name)}</td>
            <td class="n">${int(m.grams)}</td>
            <td class="n">${int(n.kcal)}</td>
            <td class="n">${round1(n.protein)}</td>
            <td class="n">${round1(n.carbs)}</td>
            <td class="n">${round1(n.fat)}</td>
          </tr>`;
        })
        .join('');
      return `<div class="day">
        <h3>${escapeHtml(formatDateFr(d.dateKey))}</h3>
        <table>
          <tr><th>Heure</th><th>Repas</th><th>Aliment</th><th class="n">g</th><th class="n">kcal</th><th class="n">Prot.</th><th class="n">Gluc.</th><th class="n">Lip.</th></tr>
          ${rows}
          <tr class="total"><td colspan="4">Total du jour</td><td class="n">${int(d.kcal)}</td><td class="n">${round1(d.protein)}</td><td class="n">${round1(d.carbs)}</td><td class="n">${round1(d.fat)}</td></tr>
        </table>
      </div>`;
    })
    .join('');

  const weightRows = recentWeights
    .map((w) => `<tr><td>${escapeHtml(formatMonthDayFr(w.dateKey))}</td><td class="n">${round1(w.kg)} kg</td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Rapport Mizane</title><style>${CSS}</style></head>
<body>
  <h1>Mizane</h1>
  <div class="muted">Rapport nutritionnel · exporté le ${escapeHtml(formatMonthDayFr(toDateKey(now)))}</div>

  <h2>Profil</h2>
  <div class="box"><span class="muted">Nom</span><b>${escapeHtml(user?.name || '—')}</b></div>
  <div class="box"><span class="muted">E-mail</span><b>${escapeHtml(user?.email || '—')}</b></div>
  <div class="box"><span class="muted">Période</span><b>${rangeText}</b></div>

  <h2>Objectifs</h2>
  <div class="box"><span class="muted">Calories</span><b>${int(goal?.kcal)} kcal</b></div>
  <div class="box"><span class="muted">Protéines</span><b>${int(goal?.protein)} g</b></div>
  <div class="box"><span class="muted">Glucides</span><b>${int(goal?.carbs)} g</b></div>
  <div class="box"><span class="muted">Lipides</span><b>${int(goal?.fat)} g</b></div>
  ${weightGoal ? `<div class="box"><span class="muted">Poids cible</span><b>${round1(weightGoal)} kg</b></div>` : ''}
  ${lastWeight ? `<div class="box"><span class="muted">Dernier poids</span><b>${round1(lastWeight.kg)} kg</b></div>` : ''}
  ${weightRows ? `<table style="width:50%"><tr><th>Date</th><th class="n">Poids</th></tr>${weightRows}</table>` : ''}

  <h2>Résumé de la période</h2>
  ${
    days.length === 0
      ? '<p class="muted">Aucun repas enregistré sur cette période.</p>'
      : `<div class="box"><span class="muted">Jours renseignés</span><b>${stats.loggedDays}</b></div>
         <div class="box"><span class="muted">Dans l’objectif</span><b>${stats.onTrackDays}</b></div>
         <div class="box"><span class="muted">Moyenne / jour</span><b>${stats.kcal} kcal</b></div>
         <div class="box"><span class="muted">Protéines</span><b>${stats.protein} g (${stats.pPct} %)</b></div>
         <div class="box"><span class="muted">Glucides</span><b>${stats.carbs} g (${stats.cPct} %)</b></div>
         <div class="box"><span class="muted">Lipides</span><b>${stats.fat} g (${stats.fPct} %)</b></div>`
  }

  ${days.length ? `<h2>Repas par jour</h2>${dayBlocks}` : ''}

  <footer>Document généré par l’application Mizane. Les valeurs nutritionnelles viennent d’Open Food Facts ou de la saisie de l’utilisateur ; elles sont données à titre indicatif.</footer>
</body></html>`;
}
