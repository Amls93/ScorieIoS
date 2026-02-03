// LF ResaMn Classifier - Frontend JavaScript
// Author: Antonio + Claude
// Date: 2026-01-28

const OXIDE_NAMES = ['Al2O3', 'BaO', 'CaO', 'Cr2O3', 'FeO', 'MgO', 'MnO', 'SiO2', 'TiO2', 'V'];
const OXIDE_LABELS = ['Al2O3', 'BaO', 'CaO', 'Cr2O3', 'FeO', 'MgO', 'MnO', 'SiO2', 'TiO2', 'V'];

const RELIABILITY_TOOLTIP_DESC =
    'Quota percentuale delle simulazioni Monte Carlo che conferma la classe stimata dal modello.';

const API_BASE_URL = (window.AppConfig && window.AppConfig.apiBaseUrl)
    ? window.AppConfig.apiBaseUrl
    : '';

function apiUrl(path) {
    if (!API_BASE_URL) {
        return path;
    }
    const base = API_BASE_URL.replace(/\/$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${cleanPath}`;
}

function openConfig() {
    const panel = document.getElementById('config-panel');
    const apiInput = document.getElementById('api-url-input');
    const recallInput = document.getElementById('safe-recall-input');

    if (apiInput) {
        apiInput.value = localStorage.getItem('api_base_url') || API_BASE_URL || '';
    }
    if (recallInput) {
        recallInput.value = localStorage.getItem('safe_recall') || (window.AppConfig && window.AppConfig.safeRecall) || '';
    }

    if (panel) {
        panel.style.display = 'flex';
    }
}

function closeConfig() {
    const panel = document.getElementById('config-panel');
    if (panel) {
        panel.style.display = 'none';
    }
}

function saveConfig() {
    const apiInput = document.getElementById('api-url-input');
    const recallInput = document.getElementById('safe-recall-input');

    const apiValue = apiInput ? apiInput.value.trim() : '';
    const recallValue = recallInput ? recallInput.value.trim() : '';

    if (apiValue) {
        localStorage.setItem('api_base_url', apiValue);
    } else {
        localStorage.removeItem('api_base_url');
    }

    if (recallValue) {
        localStorage.setItem('safe_recall', recallValue);
    } else {
        localStorage.removeItem('safe_recall');
    }

    if (window.AppConfig) {
        window.AppConfig.apiBaseUrl = localStorage.getItem('api_base_url') || window.AppConfig.apiBaseUrl || '';
        window.AppConfig.safeRecall = localStorage.getItem('safe_recall') || window.AppConfig.safeRecall || '';
    }

    const safeRecallEl = document.getElementById('safe-recall');
    if (safeRecallEl && window.AppConfig && window.AppConfig.safeRecall) {
        safeRecallEl.textContent = window.AppConfig.safeRecall;
    }

    closeConfig();
}

let currentParsedData = null;

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('prediction-form');
    const slagInput = document.getElementById('slag-input');

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await makePrediction();
    });

    slagInput.addEventListener('input', function() {
        parseAndDisplayInput();
    });

    updateCoherenceTooltip(null);

    const safeRecallEl = document.getElementById('safe-recall');
    if (safeRecallEl && window.AppConfig && window.AppConfig.safeRecall) {
        safeRecallEl.textContent = window.AppConfig.safeRecall;
    }
});

function parseInputString(inputStr) {
    let cleaned = inputStr.trim();
    cleaned = cleaned.replace(/[<>~]/g, '');
    const values = cleaned.split(/[\s\t]+/).filter(v => v.length > 0);

    if (values.length === 0) {
        return null;
    }

    const data = {};
    for (let i = 0; i < OXIDE_NAMES.length; i++) {
        const oxide = OXIDE_NAMES[i];
        if (i < values.length) {
            let val = values[i].trim();
            if (val.toUpperCase() === 'NC' || val === '' || val === '-') {
                data[oxide] = null;
            } else {
                val = val.replace(',', '.');
                const num = parseFloat(val);
                data[oxide] = isNaN(num) ? null : num;
            }
        } else {
            data[oxide] = null;
        }
    }
    return data;
}

function parseAndDisplayInput() {
    const slagInput = document.getElementById('slag-input');
    const parsedDiv = document.getElementById('parsed-values');
    const inputStr = slagInput.value;

    if (!inputStr.trim()) {
        parsedDiv.style.display = 'none';
        currentParsedData = null;
        return;
    }

    currentParsedData = parseInputString(inputStr);

    if (!currentParsedData) {
        parsedDiv.style.display = 'none';
        return;
    }

    let html = '<table><tr>';
    for (const label of OXIDE_LABELS) {
        html += '<th>' + label + '</th>';
    }
    html += '</tr><tr>';
    for (const oxide of OXIDE_NAMES) {
        const val = currentParsedData[oxide];
        if (val === null) {
            html += '<td class="null-value">mediana</td>';
        } else {
            html += '<td>' + val + '</td>';
        }
    }
    html += '</tr></table>';

    parsedDiv.innerHTML = html;
    parsedDiv.style.display = 'block';
}

function computeCoherenceIndex(probabilities, mcDistribution) {
    if (!probabilities || !mcDistribution) {
        return null;
    }

    const classes = ['NORMALE', 'ATTENZIONE', 'PERICOLO'];
    let sumDiff = 0;

    for (const cls of classes) {
        const p = probabilities[cls];
        const mc = mcDistribution[cls];

        if (typeof p !== 'number' || typeof mc !== 'number' || !isFinite(p) || !isFinite(mc)) {
            return null;
        }

        sumDiff += Math.abs(p - mc);
    }

    let coherence = 100 - 0.5 * sumDiff;
    coherence = Math.max(0, Math.min(100, coherence));

    return coherence;
}

function updateCoherenceTooltip(reliabilityIndex) {
    const tooltip = document.getElementById('mc-coherence-tooltip');

    if (!tooltip) {
        return;
    }

    let title = 'Indice di Affidabilita del Calcolo (Conferma MC %): ';

    if (typeof reliabilityIndex === 'number' && isFinite(reliabilityIndex)) {
        title += reliabilityIndex.toFixed(1) + '%';
    } else {
        title += '--';
    }

    title += '\n' + RELIABILITY_TOOLTIP_DESC;

    tooltip.textContent = title;
}

async function makePrediction() {
    const resultsDiv = document.getElementById('results');
    const loadingDiv = document.getElementById('loading');
    const slagInput = document.getElementById('slag-input');

    if (!currentParsedData) {
        currentParsedData = parseInputString(slagInput.value);
    }

    if (!currentParsedData) {
        alert('Inserire i dati della scoria');
        return;
    }

    resultsDiv.style.display = 'none';
    loadingDiv.style.display = 'block';

    if (!navigator.onLine) {
        loadingDiv.style.display = 'none';
        alert('Connessione assente. La classificazione richiede accesso al server.');
        return;
    }

    try {
        const response = await fetch(apiUrl('/api/predict'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentParsedData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Errore nella classificazione');
        }

        const result = await response.json();
        loadingDiv.style.display = 'none';
        displayResults(result);

    } catch (error) {
        loadingDiv.style.display = 'none';
        alert('Errore: ' + error.message);
        console.error('Prediction error:', error);
    }
}

function displayResults(result) {
    const resultsDiv = document.getElementById('results');

    // Semaphore
    const semaforo = document.getElementById('semaforo');
    const luce = document.getElementById('semaforo-luce');
    const classe = document.getElementById('semaforo-classe');
    const desc = document.getElementById('semaforo-desc');

    // Remove previous color classes
    semaforo.className = 'semaforo';
    luce.className = 'semaforo-luce';

    // Set color
    semaforo.classList.add('semaforo-' + result.colore);
    luce.classList.add('luce-' + result.colore);

    classe.textContent = result.classe;
    desc.textContent = result.descrizione;

    // Probability bars
    const probNorm = result.probabilita.NORMALE || 0;
    const probAtt = result.probabilita.ATTENZIONE || 0;
    const probPer = result.probabilita.PERICOLO || 0;

    document.getElementById('bar-normale').style.width = probNorm + '%';
    document.getElementById('pct-normale').textContent = probNorm.toFixed(1) + '%';

    document.getElementById('bar-attenzione').style.width = probAtt + '%';
    document.getElementById('pct-attenzione').textContent = probAtt.toFixed(1) + '%';

    document.getElementById('bar-pericolo').style.width = probPer + '%';
    document.getElementById('pct-pericolo').textContent = probPer.toFixed(1) + '%';

    // Computed values
    document.getElementById('computed-sum').textContent = result.computed_values.sum_oxides.toFixed(1) + '%';
    document.getElementById('computed-basicity').textContent = result.computed_values.B_CaO_SiO2.toFixed(2);
    document.getElementById('computed-ratio').textContent = result.computed_values.Ratio_MnO_FeO.toFixed(2);
    document.getElementById('computed-oxindex').textContent = result.computed_values.OxIndex_FeO_MnO.toFixed(1);
    const coherence = computeCoherenceIndex(
        result.probabilita,
        result.mc_summary ? result.mc_summary.distribuzione_classi : null
    );

    if (typeof coherence === 'number') {
        document.getElementById('mc-coherence').textContent = coherence.toFixed(1) + '%';
    } else {
        document.getElementById('mc-coherence').textContent = '--';
    }

    updateCoherenceTooltip(result.mc_summary ? result.mc_summary.reliability_index : null);

    // Input info
    const inputInfoDiv = document.getElementById('input-info');
    const missingInfoSpan = document.getElementById('missing-info');

    if (result.input_info.missing_count > 0) {
        missingInfoSpan.textContent = result.input_info.missing_count + ' campi sostituiti con mediane (' + result.input_info.missing_fields.join(', ') + ')';
        inputInfoDiv.style.display = 'block';
    } else {
        inputInfoDiv.style.display = 'none';
    }

    // Warnings
    const warningsDiv = document.getElementById('warnings');
    if (result.warnings && result.warnings.length > 0) {
        let warningsHTML = '<div class="warning-box">';
        warningsHTML += '<p><strong>Avvisi Qualita:</strong></p>';
        result.warnings.forEach(function(warning) {
            warningsHTML += '<p>' + warning + '</p>';
        });
        warningsHTML += '</div>';
        warningsDiv.innerHTML = warningsHTML;
        warningsDiv.style.display = 'block';
    } else {
        warningsDiv.style.display = 'none';
    }

    // Monte Carlo auto summary
    if (result.mc_summary && result.mc_summary.distribuzione_classi) {
        displayMonteCarlo({
            distribuzione_classi: result.mc_summary.distribuzione_classi,
            classe_piu_frequente: result.mc_summary.classe_piu_frequente,
            colore_piu_frequente: result.mc_summary.colore_piu_frequente,
            valid_simulations: result.mc_summary.valid_simulations,
            n_simulations: result.mc_summary.n_simulations
        });
    }

    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function newPrediction() {
    document.getElementById('prediction-form').reset();
    document.getElementById('parsed-values').style.display = 'none';
    currentParsedData = null;
    document.getElementById('results').style.display = 'none';
    document.getElementById('montecarlo-section').style.display = 'none';
    updateCoherenceTooltip(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function copyResult() {
    const classe = document.getElementById('semaforo-classe').textContent;
    const desc = document.getElementById('semaforo-desc').textContent;
    const pNorm = document.getElementById('pct-normale').textContent;
    const pAtt = document.getElementById('pct-attenzione').textContent;
    const pPer = document.getElementById('pct-pericolo').textContent;

    const text = 'LF ResaMn - Classificazione\n' +
        '===========================\n' +
        'Classe: ' + classe + '\n' +
        'Descrizione: ' + desc + '\n\n' +
        'Probabilita:\n' +
        '- NORMALE: ' + pNorm + '\n' +
        '- ATTENZIONE: ' + pAtt + '\n' +
        '- PERICOLO: ' + pPer + '\n\n' +
        'Valori Calcolati:\n' +
        '- Somma Ossidi: ' + document.getElementById('computed-sum').textContent + '\n' +
        '- Basicita: ' + document.getElementById('computed-basicity').textContent + '\n' +
        '- Ratio MnO/FeO: ' + document.getElementById('computed-ratio').textContent + '\n' +
        '- OxIndex: ' + document.getElementById('computed-oxindex').textContent + '\n' +
        '- Indice di Coerenza Modello-MC (%): ' + document.getElementById('mc-coherence').textContent + '\n';

    navigator.clipboard.writeText(text).then(function() {
        alert('Risultato copiato negli appunti');
    }).catch(function(err) {
        console.error('Copy failed:', err);
        alert('Errore copia: ' + err);
    });
}

async function runMonteCarlo() {
    const loadingDiv = document.getElementById('loading');
    const mcSection = document.getElementById('montecarlo-section');

    if (!currentParsedData) {
        alert('Eseguire prima una analisi');
        return;
    }

    loadingDiv.style.display = 'block';
    mcSection.style.display = 'none';

    if (!navigator.onLine) {
        loadingDiv.style.display = 'none';
        alert('Connessione assente. La simulazione Monte Carlo richiede accesso al server.');
        return;
    }

    const data = Object.assign({}, currentParsedData, {
        n_simulations: 3000,
        noise_pct: 5.0
    });

    try {
        const response = await fetch(apiUrl('/api/montecarlo'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Errore Monte Carlo');
        }

        const result = await response.json();
        loadingDiv.style.display = 'none';
        displayMonteCarlo(result);

    } catch (error) {
        loadingDiv.style.display = 'none';
        alert('Errore Monte Carlo: ' + error.message);
        console.error('Monte Carlo error:', error);
    }
}

function displayMonteCarlo(result) {
    const mcSection = document.getElementById('montecarlo-section');
    const mcResult = document.getElementById('mc-result');

    var dist = result.distribuzione_classi;
    var colori = { 'NORMALE': 'verde', 'ATTENZIONE': 'giallo', 'PERICOLO': 'rosso' };

    var html = '<div class="mc-bars">';
    ['NORMALE', 'ATTENZIONE', 'PERICOLO'].forEach(function(cls) {
        var pct = dist[cls] || 0;
        var col = colori[cls];
        html += '<div class="mc-bar-row">';
        html += '<span class="mc-bar-label">' + cls + '</span>';
        html += '<div class="mc-bar-bg">';
        html += '<div class="mc-bar mc-bar-' + col + '" style="width: ' + pct + '%;"></div>';
        html += '</div>';
        html += '<span class="mc-bar-pct">' + pct.toFixed(1) + '%</span>';
        html += '</div>';
    });
    html += '</div>';

    html += '<p class="mc-verdict">Risultato piu frequente: <strong class="verdict-' + result.colore_piu_frequente + '">' + result.classe_piu_frequente + '</strong></p>';

    mcResult.innerHTML = html;

    document.getElementById('mc-simulations').textContent =
        result.valid_simulations + ' simulazioni valide su ' + result.n_simulations + ' richieste';

    mcSection.style.display = 'block';
    mcSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
