const API_URL = "http://127.0.0.1:8000";
let chartInstance = null;
let network = null;

// Initialize Dashboard
window.onload = async () => {
    // Load Topics for Dropdown
    const topicsRes = await fetch(`${API_URL}/topics`);
    const topicsData = await topicsRes.json();
    document.getElementById('topicSelector').innerHTML = topicsData.topics.map(t => `<option value="${t}">${t}</option>`).join('');

    // Initialize an empty/placeholder graph
    const container = document.getElementById('network-graph');
    const options = {
        nodes: { shape: 'dot' },
        edges: { color: '#475569', smooth: { type: 'continuous' } },
        physics: { 
            barnesHut: { gravitationalConstant: -2000, centralGravity: 0.3, springLength: 150 } 
        },
        interaction: { hover: true }
    };
    // Create the network instance globally so we can update it later
    network = new vis.Network(container, {nodes: [], edges: []}, options);
};

// --- NEW: Quick Preset Selection ---
function quickSelect(conceptName) {
    const selector = document.getElementById('topicSelector');
    // Check if the concept exists in our dropdown
    let exists = false;
    for (let i = 0; i < selector.options.length; i++) {
        if (selector.options[i].value === conceptName) {
            exists = true;
            break;
        }
    }
    
    if (exists) {
        selector.value = conceptName; // Change the dropdown
        analyzeConcept();             // Fire the API call
    } else {
        alert(`${conceptName} is not in the current dataset!`);
    }
}

async function analyzeConcept() {
    const concept = document.getElementById('topicSelector').value;
    const res = await fetch(`${API_URL}/recommend/${concept}`);
    const data = await res.json();

    // 1. Update Metrics
    document.getElementById('m-freq').innerText = data.metrics.frequency || 0;
    document.getElementById('m-easy').innerText = data.metrics.easy_count || 0;
    document.getElementById('m-med').innerText = data.metrics.medium_count || 0;
    document.getElementById('m-hard').innerText = data.metrics.hard_count || 0;

    // 2. Update Difficulty Chart
    const ctx = document.getElementById('diffChart').getContext('2d');
    if(chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Easy', 'Medium', 'Hard'],
            datasets: [{
                data: [data.metrics.easy_count, data.metrics.medium_count, data.metrics.hard_count],
                backgroundColor: ['#34d399', '#fbbf24', '#fb7185'],
                borderWidth: 0
            }]
        },
        options: { cutout: '70%', plugins: { legend: { position: 'bottom', labels: {color: 'white'} } } }

    });
    // --- NEW: Render Raw Math Rules Table ---
    const rulesBody = document.getElementById('rulesTableBody');
    if (!data.raw_rules || data.raw_rules.length === 0) {
        rulesBody.innerHTML = `<tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No strong association rules found in the dataset.</td></tr>`;
    } else {
        let rulesHtml = '';
        data.raw_rules.forEach(rule => {
            // Determine color for lift score (High lift = greener)
            let liftColor = rule.lift > 2.0 ? 'text-emerald-400' : rule.lift > 1.5 ? 'text-amber-400' : 'text-slate-300';
            
            rulesHtml += `
                <tr class="hover:bg-slate-800/50 transition-colors">
                    <td class="px-4 py-3 font-medium text-slate-200 flex items-center gap-3">
                        <span class="bg-slate-700 px-2 py-1 rounded text-xs text-slate-300">${concept}</span>
                        <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                        <span class="bg-blue-900/40 border border-blue-700/50 px-2 py-1 rounded text-xs text-blue-300">${rule.consequent}</span>
                    </td>
                    <td class="px-4 py-3 font-mono">${rule.support}%</td>
                    <td class="px-4 py-3 font-mono">${rule.confidence}%</td>
                    <td class="px-4 py-3 font-mono font-bold text-right ${liftColor}">${rule.lift}x</td>
                </tr>
            `;
        });
        rulesBody.innerHTML = rulesHtml;
    }

// 3. Update Roadmap Timeline with Advanced Tooltips
    const timeline = document.getElementById('roadmapTimeline');
    let html = `<div class="bg-blue-900/50 px-5 py-2 rounded-lg border border-blue-500 text-blue-200 font-bold shadow-lg">${concept}</div>`;
    
    data.roadmap.forEach(step => {
        html += `<div class="text-slate-600 text-xl font-black">➔</div>`;
        
        // 🟢 NEW: Relative container with Group Hover for Tooltip 🟢
        html += `
        <div class="relative group cursor-pointer z-10" onclick="document.getElementById('topicSelector').value='${step.concept}'; analyzeConcept();">
            
            <div class="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-lg border border-slate-600 transition-all flex flex-col items-center shadow-lg group-hover:border-emerald-500">
                <span class="font-bold text-emerald-400">${step.concept}</span>
                <span class="text-[10px] text-slate-400 mt-1 uppercase tracking-widest">View Details</span>
            </div>

            <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 w-56 bg-slate-900 text-white text-xs rounded-xl p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-2xl border border-slate-700 flex flex-col gap-2">
                
                <div class="font-bold text-emerald-400 border-b border-slate-700 pb-2 mb-1 flex items-center justify-between">
                    Rule Metrics
                    <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                
                <div class="flex justify-between items-center">
                    <span class="text-slate-400">Confidence:</span>
                    <span class="font-mono font-bold text-blue-300">${step.confidence}%</span>
                </div>
                
                <div class="flex justify-between items-center">
                    <span class="text-slate-400">Lift Factor:</span>
                    <span class="font-mono font-bold text-purple-300">${step.lift}x</span>
                </div>
                
                <div class="text-[10px] text-slate-400 leading-relaxed mt-2 bg-slate-800 p-2 rounded border border-slate-700">
                    If you master <strong>${concept}</strong>, you are <strong>${step.lift}x</strong> more statistically likely to successfully transition to <strong>${step.concept}</strong>.
                </div>

                <div class="absolute top-full left-1/2 transform -translate-x-1/2 border-8 border-transparent border-t-slate-700"></div>
                <div class="absolute top-[calc(100%-1px)] left-1/2 transform -translate-x-1/2 border-8 border-transparent border-t-slate-900"></div>
            </div>
            
        </div>`;
    });
    timeline.innerHTML = html;

    // 4. Update the Graph Dynamically
    const newGraphData = {
        nodes: new vis.DataSet(data.graph.nodes),
        edges: new vis.DataSet(data.graph.edges)
    };
    network.setData(newGraphData); // This swaps out the messy graph for the clean one

    // ... existing code in analyzeConcept() ...
    // network.setData(newGraphData);

    // --- NEW: Fetch and Render Problems ---
    try {
        const probRes = await fetch(`${API_URL}/problems/${concept}`);
        const probData = await probRes.json();
        
        const tbody = document.getElementById('problemTableBody');
        if (probData.problems.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="px-4 py-4 text-center">No problems found for this topic.</td></tr>`;
            return;
        }

        let tableHtml = '';
        probData.problems.forEach(p => {
            let badgeColor = p.difficulty.toLowerCase() === 'easy' ? 'bg-emerald-900/50 text-emerald-400 border-emerald-700' :
                             p.difficulty.toLowerCase() === 'medium' ? 'bg-amber-900/50 text-amber-400 border-amber-700' :
                             'bg-rose-900/50 text-rose-400 border-rose-700';

            // Check if this problem is in our saved solved list
            const isSolved = solvedProblems.includes(p.title) ? 'checked' : '';

            tableHtml += `
                <tr class="hover:bg-slate-800/50 transition-colors group">
                    <td class="px-4 py-3 font-medium text-slate-200 flex items-center gap-3">
                        <input type="checkbox" onchange="toggleProblem(this, '${p.title.replace(/'/g, "\\'")}')" 
                               class="problem-checkbox w-4 h-4 rounded border-slate-600 text-emerald-500 focus:ring-emerald-500/50 bg-slate-800 cursor-pointer" ${isSolved}>
                        <span class="group-hover:text-white transition-colors">${p.title}</span>
                    </td>
                    <td class="px-4 py-3"><span class="px-2 py-1 text-xs rounded border ${badgeColor}">${p.difficulty}</span></td>
                    <td class="px-4 py-3">${p.acceptance}</td>
                    <td class="px-4 py-3 text-right">
                        <a href="${p.url}" target="_blank" class="text-blue-400 hover:text-blue-300 font-medium">Solve ↗</a>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = tableHtml;
        
        // Instantly calculate the score for the newly loaded table
        calculateEfficiency();
    } catch (error) {
        console.error("Failed to load problems:", error);
    }
}

// --- NEW: Learning Efficiency Tracking ---
let solvedProblems = JSON.parse(localStorage.getItem('algoCompassSolved')) || [];

function toggleProblem(checkbox, title) {
    if (checkbox.checked) {
        if (!solvedProblems.includes(title)) solvedProblems.push(title);
    } else {
        solvedProblems = solvedProblems.filter(t => t !== title);
    }
    localStorage.setItem('algoCompassSolved', JSON.stringify(solvedProblems));
    calculateEfficiency();
}

function calculateEfficiency() {
    const checkboxes = document.querySelectorAll('.problem-checkbox');
    if (checkboxes.length === 0) return;

    let localSolved = 0;
    checkboxes.forEach(cb => { if(cb.checked) localSolved++; });
    
    // Calculate percentage
    const percentage = Math.round((localSolved / checkboxes.length) * 100);
    
    // Update UI
    document.getElementById('scoreText').innerText = `${percentage}%`;
    // 88 is the circumference of our SVG circle. 
    // dashoffset = 88 means 0% filled. dashoffset = 0 means 100% filled.
    const offset = 88 - (88 * percentage) / 100;
    document.getElementById('scoreRing').style.strokeDashoffset = offset;

    if (percentage === 100) {
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#34d399', '#3b82f6', '#a855f7']
    });
}
}

// --- NEW: Export PDF Functionality ---
async function exportRoadmap() {
    const btn = document.getElementById('exportBtn');
    const originalText = btn.innerHTML;
    btn.innerHTML = `<span class="animate-pulse">Generating PDF...</span>`;
    
    try {
        // Target the main scrollable container
        const element = document.querySelector('main'); 
        
        // Take a high-res screenshot
        const canvas = await html2canvas(element, {
            scale: 2, 
            backgroundColor: '#0f172a',
            useCORS: true
        });
        
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        // Add image to PDF and trigger download
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`AlgoCompass_${document.getElementById('topicSelector').value || 'Roadmap'}.pdf`);
        
    } catch (error) {
        console.error("Export failed:", error);
        alert("Failed to export PDF.");
    } finally {
        btn.innerHTML = originalText;
    }
}

// --- NEW: Live Search System ---
let searchTimeout = null;

async function handleSearch() {
    const query = document.getElementById('searchInput').value;
    const resultsBox = document.getElementById('searchResults');
    
    // Hide box if query is too short
    if (query.length < 2) {
        resultsBox.classList.add('hidden');
        return;
    }

    // Debounce to prevent spamming the API on every keystroke
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
        try {
            const res = await fetch(`${API_URL}/search?q=${query}`);
            const data = await res.json();
            
            if (data.topics.length === 0 && data.problems.length === 0) {
                resultsBox.innerHTML = `<div class="p-4 text-sm text-slate-400 text-center">No results found for "${query}"</div>`;
            } else {
                let html = '';
                
                // Render Topics
                if (data.topics.length > 0) {
                    html += `<div class="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-900/50">DSA Topics</div>`;
                    data.topics.forEach(t => {
                        html += `<div onclick="document.getElementById('topicSelector').value='${t}'; analyzeConcept(); document.getElementById('searchResults').classList.add('hidden'); document.getElementById('searchInput').value='';" class="px-4 py-3 hover:bg-slate-700 cursor-pointer flex items-center gap-2 text-sm text-blue-300 transition-colors">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"></path></svg>
                            ${t}
                        </div>`;
                    });
                }
                
                // Render Problems
                if (data.problems.length > 0) {
                    html += `<div class="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-900/50">LeetCode Problems</div>`;
                    data.problems.forEach(p => {
                        let badgeColor = p.difficulty.toLowerCase() === 'easy' ? 'text-emerald-400' : p.difficulty.toLowerCase() === 'medium' ? 'text-amber-400' : 'text-rose-400';
                        html += `<a href="${p.url}" target="_blank" class="px-4 py-3 hover:bg-slate-700 flex flex-col gap-1 transition-colors border-t border-slate-700/50 block">
                            <span class="text-sm text-slate-200 truncate">${p.title}</span>
                            <span class="text-[10px] font-bold ${badgeColor} uppercase">${p.difficulty}</span>
                        </a>`;
                    });
                }
                
                resultsBox.innerHTML = html;
            }
            resultsBox.classList.remove('hidden');
        } catch (error) {
            console.error("Search failed", error);
        }
    }, 300); // 300ms delay
}

// Close dropdowns if the user clicks anywhere else on the screen
document.addEventListener('click', (e) => {
    // 1. Search Dropdown logic
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    if (searchInput && searchResults && !searchInput.contains(e.target) && !searchResults.contains(e.target)) {
        searchResults.classList.add('hidden');
    }

    // 2. Profile Menu logic
    const profileMenu = document.getElementById('profileMenu');
    // We check if the click target is NOT the menu itself and NOT the button that opens it
    if (profileMenu && !profileMenu.contains(e.target) && !e.target.closest('button[onclick="toggleProfileMenu()"]')) {
        profileMenu.classList.add('hidden');
    }
});

async function loadGlobalStats() {
    const res = await fetch(`${API_URL}/stats`);
    const data = await res.json();
    
    const panel = document.getElementById('insightsPanel');
    panel.innerHTML = `
        <div class="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p class="text-slate-400 text-xs uppercase tracking-wider font-bold">Total Problems</p>
            <p class="text-2xl text-white font-black">${data.total_problems}</p>
        </div>
        <div class="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p class="text-slate-400 text-xs uppercase tracking-wider font-bold">Unique Topics</p>
            <p class="text-2xl text-blue-400 font-black">${data.total_topics}</p>
        </div>
        <div class="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p class="text-slate-400 text-xs uppercase tracking-wider font-bold">Avg Acceptance</p>
            <p class="text-2xl text-emerald-400 font-black">${data.avg_acceptance}</p>
        </div>
        <div class="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p class="text-slate-400 text-xs uppercase tracking-wider font-bold">Patterns Found</p>
            <p class="text-2xl text-purple-400 font-black">150+</p>
        </div>
    `;
}

// Call this at the very end of your script.js
loadGlobalStats();

function toggleSolve(problemTitle) {
    let solvedList = JSON.parse(localStorage.getItem('solvedProblems') || '[]');
    
    if (solvedList.includes(problemTitle)) {
        solvedList = solvedList.filter(t => t !== problemTitle);
    } else {
        solvedList.push(problemTitle);
    }
    
    localStorage.setItem('solvedProblems', JSON.stringify(solvedList));
    
    // Refresh the UI
    analyzeConcept(); 
    updateEfficiencyScore();
}

function updateEfficiencyScore() {
    const solvedList = JSON.parse(localStorage.getItem('solvedProblems') || '[]');
    const totalRecommended = 10; // We usually show 10 problems
    
    // Calculate percentage (capped at 100%)
    const score = Math.min(Math.round((solvedList.length / totalRecommended) * 100), 100);
    
    // Update Text
    document.getElementById('scoreText').innerText = score + '%';
    
    // Update Circular Ring (SVG Dashoffset math)
    // Stroke-dasharray is 88 (Circumference of r=14)
    const ring = document.getElementById('scoreRing');
    const offset = 88 - (88 * score) / 100;
    ring.style.strokeDashoffset = offset;
}

// Initialize score on page load
updateEfficiencyScore();

async function initStats() {
    const res = await fetch(`${API_URL}/dataset-stats`);
    const data = await res.json();
    
    document.getElementById('m-freq').innerText = data.total;
    document.getElementById('m-easy').innerText = data.easy;
    document.getElementById('m-med').innerText = data.medium;
    document.getElementById('m-hard').innerText = data.hard;

    async function renderPopularityChart() {
    const res = await fetch(`${API_URL}/dataset-stats`);
    const data = await res.json();
    
    // Sort and take top 10
    const topTopics = Object.entries(data.topic_distribution)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    new Chart(document.getElementById('popularityChart'), {
        type: 'bar',
        data: {
            labels: topTopics.map(t => t[0]),
            datasets: [{
                label: 'Number of Problems',
                data: topTopics.map(t => t[1]),
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: '#3b82f6',
                borderWidth: 1
            }]
        },
        options: {
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: { x: { grid: { color: '#1e293b' } }, y: { grid: { display: false } } }
        }
    });
}
}
initStats();

let originalEdges = null;

// Call this inside your graph rendering logic once data is fetched
function initGraphFilters(data) {
    originalEdges = data.graph.edges;
    
    const updateGraph = () => {
        const minConf = document.getElementById('confSlider').value;
        const minLift = document.getElementById('liftSlider').value;
        
        document.getElementById('confVal').innerText = minConf;
        document.getElementById('liftVal').innerText = minLift;

        const filteredEdges = originalEdges.filter(e => e.confidence >= minConf && e.lift >= minLift);
        network.setData({ nodes: new vis.DataSet(data.graph.nodes), edges: new vis.DataSet(filteredEdges) });
    };

    document.getElementById('confSlider').oninput = updateGraph;
    document.getElementById('liftSlider').oninput = updateGraph;
}

function renderProgressionChart(roadmap) {
    const labels = roadmap.map(r => r.concept);
    const easyData = roadmap.map(r => r.metrics.easy_count);
    const medData = roadmap.map(r => r.metrics.medium_count);
    const hardData = roadmap.map(r => r.metrics.hard_count);

    new Chart(document.getElementById('progressionChart'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { label: 'Easy', data: easyData, backgroundColor: '#34d399' },
                { label: 'Medium', data: medData, backgroundColor: '#fbbf24' },
                { label: 'Hard', data: hardData, backgroundColor: '#fb7185' }
            ]
        },
        options: {
            responsive: true,
            scales: { x: { stacked: true }, y: { stacked: true } }
        }
    });
}

// --- 🟢 GLOBAL ANALYTICS & TAB SWITCHING 🟢 ---
let popularityChartInstance = null;
let globalDiffChartInstance = null;
let scatterChartInstance = null;
let typedInsightInstance = null;

function switchTab(tabName) {
    const mainView = document.getElementById('dashboard-main-view');
    const analyticsView = document.getElementById('global-analytics-view');
    
    if (tabName === 'analytics') {
        mainView.classList.add('hidden');
        analyticsView.classList.remove('hidden');
        renderGlobalCharts(); 
    } else {
        analyticsView.classList.add('hidden');
        mainView.classList.remove('hidden');
    }
}

async function renderGlobalCharts() {
    try {
        const res = await fetch(`${API_URL}/dataset-stats`);
        const data = await res.json();
        
        // --- 1. Top Topics Bar Chart ---
        const popCtx = document.getElementById('popularityChart').getContext('2d');
        if (popularityChartInstance) popularityChartInstance.destroy();
        popularityChartInstance = new Chart(popCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(data.topic_distribution),
                datasets: [{
                    label: 'Problems',
                    data: Object.values(data.topic_distribution),
                    backgroundColor: '#3b82f6',
                    borderRadius: 4
                }]
            },
            options: { 
                indexAxis: 'y', maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { color: '#1e293b' }, ticks: { color: '#94a3b8' } },
                    y: { grid: { display: false }, ticks: { color: '#f8fafc' } }
                }
            }
        });

        // --- 2. Global Difficulty Doughnut ---
        const diffCtx = document.getElementById('globalDiffChart').getContext('2d');
        if (globalDiffChartInstance) globalDiffChartInstance.destroy();
        globalDiffChartInstance = new Chart(diffCtx, {
            type: 'doughnut',
            data: {
                labels: ['Easy', 'Medium', 'Hard'],
                datasets: [{
                    data: [data.easy, data.medium, data.hard],
                    backgroundColor: ['#34d399', '#fbbf24', '#fb7185'],
                    borderWidth: 2,
                    borderColor: '#1e293b'
                }]
            },
            options: { 
                maintainAspectRatio: false, cutout: '75%',
                plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 20 } } }
            }
        });

 // --- 3. Apriori Scatter Plot (FIXED) ---
        const scatterCtx = document.getElementById('scatterChart').getContext('2d');
        if (scatterChartInstance) scatterChartInstance.destroy();
        
        // Format data for Chart.js Bubble/Scatter with a strictly capped radius!
        const formattedScatter = data.rule_scatter.map(r => ({
            x: r.x, 
            y: r.y, 
            // 🟢 FIX: Radius is min 4px, max 15px, regardless of how crazy the Lift gets
            r: Math.min(Math.max(r.lift * 2, 4), 15), 
            ruleName: r.rule, 
            liftValue: r.lift
        }));

        scatterChartInstance = new Chart(scatterCtx, {
            type: 'bubble', 
            data: {
                datasets: [{
                    label: 'Association Rules',
                    data: formattedScatter,
                    backgroundColor: 'rgba(168, 85, 247, 0.4)', // 🟢 FIX: Lowered opacity for a heatmap effect
                    borderColor: '#a855f7',
                    borderWidth: 1
                }]
            },
            options: {
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const pt = context.raw;
                                return `${pt.ruleName} | Supp: ${pt.x}% | Conf: ${pt.y}% | Lift: ${pt.liftValue}x`;
                            }
                        }
                    }
                },
                scales: {
                    x: { 
                        title: { display: true, text: 'Support (%)', color: '#94a3b8' },
                        grid: { color: '#1e293b' }, ticks: { color: '#94a3b8' }
                    },
                    y: { 
                        title: { display: true, text: 'Confidence (%)', color: '#94a3b8' },
                        grid: { color: '#1e293b' }, ticks: { color: '#94a3b8' }
                    }
                }
            }
        });

        // --- 4. Initialize AI Typing Effect ---
        if (!typedInsightInstance) {
            typedInsightInstance = new Typed('#insight-text', {
                strings: [
                    'Mapping rule Support vs. Confidence...', 
                    'Calculating Lift Factor anomalies...', 
                    'Discovering hidden algorithmic patterns...',
                    'Optimizing LeetCode learning paths...'
                ],
                typeSpeed: 40,
                backSpeed: 20,
                backDelay: 2500, // Waits 2.5 seconds before backspacing
                loop: true,
                showCursor: true,
                cursorChar: '|'
            });
        }

    } catch (error) {
        console.error("Failed to load global charts:", error);
    }
}

// --- Profile Menu Toggle ---
function toggleProfileMenu() {
    const menu = document.getElementById('profileMenu');
    menu.classList.toggle('hidden');
}

// --- 🟢 STORYBOOK THEME TOGGLE 🟢 ---
function toggleStoryMode() {
    const isStory = document.body.classList.toggle('story-mode');
    const btn = document.getElementById('themeToggleBtn');

    if (isStory) {
        btn.innerHTML = `<svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"></path></svg> Tech Mode`;
        
        // Make the Vis.js Graph look organic
        if (network) {
            network.setOptions({
                nodes: { 
                    color: { background: '#8fbc8f', border: '#5c4a3d' }, 
                    font: { color: '#4a3f35', face: 'Kalam', size: 16 } 
                },
                edges: { color: '#8b7355', width: 2 }
            });
        }
    } else {
        btn.innerHTML = `<svg class="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg> Sketch Mode`;
        
        // Revert Vis.js Graph back to sleek dark mode
        if (network) {
            network.setOptions({
                nodes: { 
                    color: { background: '#3b82f6', border: '#2563eb' }, 
                    font: { color: '#f8fafc', face: 'Inter', size: 14 } 
                },
                edges: { color: '#475569', width: 1 }
            });
        }
    }
}

// --- 🟢 AUTHENTICATION GUARD 🟢 ---
async function checkAuth() {
    const token = localStorage.getItem("algo_token");
    if (!token) {
        window.location.href = "index.html"; // Redirect to login
        return;
    }

    // Verify token with backend
    try {
        const res = await fetch(`${API_URL}/verify-token`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) {
            // Token expired or invalid
            localStorage.removeItem("algo_token");
            window.location.href = "index.html";
        } else {
            // Update Profile UI with logged-in username
            const username = localStorage.getItem("algo_user");
            document.getElementById('profileUsername').innerText = username;
        }
    } catch (e) {
        console.error("Auth check failed");
    }
    if (!res.ok) {
            // Token expired or invalid
            localStorage.removeItem("algo_token");
            window.location.href = "index.html";
        } else {
            // 🟢 UPDATES THE UI WITH THE ACTUAL USERNAME 🟢
            const username = localStorage.getItem("algo_user");
            if (username) {
                document.getElementById('profileUsername').innerText = username;
            }
        }
}

// Run this immediately before loading the dashboard charts
checkAuth();

// --- 🟢 LOGOUT FUNCTION 🟢 ---
function logout() {
    // 1. Remove the security token
    localStorage.removeItem("algo_token");
    
    // 2. Remove the saved username
    localStorage.removeItem("algo_user");
    
    // 3. Redirect back to the Auth screen
    window.location.href = "index.html";
}