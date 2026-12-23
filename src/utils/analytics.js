// Préparation des données de la vue Analytics (fonctions pures, testées).
// Les configurations produites sont du JSON pur (aucune fonction) : elles sont
// envoyées telles quelles à Chart.js sur le web et à la WebView sur mobile.
import { weeklyTotals, formatDateFr, formatMonthDayFr } from './nutrition';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function buildAnalytics({ meals = [], weightLog = [], days = 7, endDate = new Date() }) {
  const totals = weeklyTotals(meals, days, endDate);
  const weights = new Map(weightLog.map((w) => [w.dateKey, w.kg]));
  const logged = totals.filter((d) => d.kcal > 0);

  return {
    days: totals,
    labels: totals.map((d) =>
      days <= 7 ? formatDateFr(d.dateKey).split(' ').slice(0, 2).join(' ') : formatMonthDayFr(d.dateKey)
    ),
    weights: totals.map((d) => (weights.has(d.dateKey) ? weights.get(d.dateKey) : null)),
    loggedDays: logged.length,
    averageKcal: logged.length ? Math.round(logged.reduce((s, d) => s + d.kcal, 0) / logged.length) : 0,
  };
}

function baseOptions(colors, { stacked = false, beginAtZero = true } = {}) {
  const ticks = { color: colors.secondaryLabel, font: { size: 11 } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'bottom', labels: { color: colors.label, usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
      tooltip: {
        backgroundColor: colors.label,
        titleColor: colors.background,
        bodyColor: colors.background,
        usePointStyle: true,
      },
    },
    scales: {
      x: { stacked, grid: { display: false }, ticks: { ...ticks, maxRotation: 0, autoSkip: true, maxTicksLimit: 7 } },
      y: { stacked, beginAtZero, grid: { color: colors.hairline }, ticks },
    },
  };
}

function goalLine(label, value, length, color) {
  return {
    type: 'line',
    label,
    data: Array(length).fill(value),
    borderColor: color,
    backgroundColor: color,
    borderDash: [6, 4],
    borderWidth: 2,
    pointRadius: 0,
    pointStyle: 'line',
    order: 0,
  };
}

export function calorieChart(analytics, goalKcal, colors) {
  const goal = num(goalKcal);
  const options = baseOptions(colors);
  // Les deux séries se superposent : chaque jour n'a de valeur que dans l'une d'elles.
  options.scales.x.stacked = true;
  return {
    type: 'bar',
    data: {
      labels: analytics.labels,
      datasets: [
        {
          label: 'Consommé (kcal)',
          data: analytics.days.map((d) => (d.kcal > goal ? null : d.kcal)),
          backgroundColor: colors.primary,
          pointStyle: 'rect',
          order: 1,
        },
        {
          label: 'Au-dessus (kcal)',
          data: analytics.days.map((d) => (d.kcal > goal ? d.kcal : null)),
          backgroundColor: colors.overGoal,
          pointStyle: 'rect',
          order: 1,
        },
        goalLine('Objectif (kcal)', goal, analytics.days.length, colors.label),
      ],
    },
    options,
  };
}

export function macroStackChart(analytics, colors) {
  const series = [
    ['Protéines (g)', 'protein', colors.primary],
    ['Glucides (g)', 'carbs', colors.accent],
    ['Lipides (g)', 'fat', colors.secondaryLabel],
  ];
  return {
    type: 'bar',
    data: {
      labels: analytics.labels,
      datasets: series.map(([label, key, color]) => ({
        label,
        data: analytics.days.map((d) => d[key]),
        backgroundColor: color,
        pointStyle: 'rect',
      })),
    },
    options: baseOptions(colors, { stacked: true }),
  };
}

// Renvoie null quand aucune pesée ne tombe dans la période.
export function weightChart(analytics, weightGoal, colors) {
  if (!analytics.weights.some((w) => w != null)) return null;
  const datasets = [
    {
      type: 'line',
      label: 'Poids (kg)',
      data: analytics.weights,
      borderColor: colors.primary,
      backgroundColor: colors.primary,
      borderWidth: 2,
      pointRadius: 3,
      pointHitRadius: 12,
      tension: 0.25,
      spanGaps: true,
    },
  ];
  if (weightGoal != null) {
    datasets.push(goalLine('Objectif (kg)', weightGoal, analytics.days.length, colors.accent));
  }
  return {
    type: 'line',
    data: { labels: analytics.labels, datasets },
    options: baseOptions(colors, { beginAtZero: false }),
  };
}
