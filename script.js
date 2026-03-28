document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('userInput');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const submitBtn = document.getElementById('submitBtn');
    const resultSection = document.getElementById('resultSection');
    const loader = document.getElementById('loader');
    const aiResponse = document.getElementById('aiResponse');
    const errorMessage = document.getElementById('errorMessage');

    // Add a shake animation definition dynamically for validation feedback
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
            20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
    `;
    document.head.appendChild(style);

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
    }

    // Extracted render logic into dedicated function
    function renderDashboard(parsedData) {
        // Fallback colors for Missing/Unknown states
        const riskClass = parsedData.risk_level ? parsedData.risk_level.toLowerCase() : 'n/a';
        let riskColor = '#facc15'; // Yellow fallback
        if (riskClass === 'high') riskColor = '#ef4444'; // Red
        if (riskClass === 'low') riskColor = '#22c55e'; // Green
        if (riskClass === 'unknown' || riskClass === 'n/a') riskColor = '#94a3b8'; // Grey missing
        
        const riskBg = riskColor === '#22c55e' ? 'rgba(34, 197, 94, 0.1)' : 
                       riskColor === '#facc15' ? 'rgba(250, 204, 21, 0.1)' : 
                       riskColor === '#ef4444' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(15, 23, 42, 0.4)';
        
        const riskBorder = riskColor === '#22c55e' ? 'rgba(34, 197, 94, 0.3)' : 
                           riskColor === '#facc15' ? 'rgba(250, 204, 21, 0.3)' : 
                           riskColor === '#ef4444' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.05)';

        const urgencyClass = parsedData.urgency ? parsedData.urgency.toLowerCase() : 'n/a';
        let urgencyColor = '#fb923c'; // Orange fallback
        if (urgencyClass === 'emergency') urgencyColor = '#ef4444'; // Red
        if (urgencyClass === 'normal') urgencyColor = '#38bdf8'; // Blue
        if (urgencyClass === 'unknown' || urgencyClass === 'n/a') urgencyColor = '#94a3b8'; // Grey missing

        const urgencyBg = urgencyColor === '#ef4444' ? 'rgba(239, 68, 68, 0.1)' :
                          urgencyColor === '#38bdf8' ? 'rgba(56, 189, 248, 0.1)' :
                          urgencyColor === '#fb923c' ? 'rgba(251, 146, 60, 0.1)' : 'rgba(15, 23, 42, 0.4)';
                          
        const urgencyBorder = urgencyColor === '#ef4444' ? 'rgba(239, 68, 68, 0.3)' :
                              urgencyColor === '#38bdf8' ? 'rgba(56, 189, 248, 0.3)' :
                              urgencyColor === '#fb923c' ? 'rgba(251, 146, 60, 0.3)' : 'rgba(255, 255, 255, 0.05)';

        const icons = {
            risk: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="info-icon" stroke="${riskColor}"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`,
            urgency: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="info-icon" stroke="${urgencyColor}"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
            type: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="info-icon" stroke="#a78bfa"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>`,
            summary: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" class="card-icon" stroke="#3b82f6"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
            action: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" class="card-icon" stroke="#10b981"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
            resources: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" class="card-icon" stroke="#ec4899"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>`
        };

        const hasResources = Array.isArray(parsedData.resources) && parsedData.resources.length > 0;
        const resourcesHtml = hasResources
            ? `<ul>${parsedData.resources.map(r => `<li>${r}</li>`).join('')}</ul>`
            : '<p>No specific resources suggested.</p>';

        aiResponse.innerHTML = `
            <div class="metrics-grid">
                <div class="metric-card" style="background: ${riskBg}; border-color: ${riskBorder}; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                    <div class="metric-icon" style="background: rgba(255,255,255,0.1);">${icons.risk}</div>
                    <div class="metric-content">
                        <span class="metric-label">Risk Level</span>
                        <span class="metric-value" style="color: ${riskColor}; text-shadow: 0 0 8px ${riskColor}40;">${parsedData.risk_level || 'N/A'}</span>
                    </div>
                </div>
                <div class="metric-card" style="background: ${urgencyBg}; border-color: ${urgencyBorder}; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                    <div class="metric-icon" style="background: rgba(255,255,255,0.1);">${icons.urgency}</div>
                    <div class="metric-content">
                        <span class="metric-label">Urgency</span>
                        <span class="metric-value" style="color: ${urgencyColor}; text-shadow: 0 0 8px ${urgencyColor}40;">${parsedData.urgency || 'N/A'}</span>
                    </div>
                </div>
                <div class="metric-card">
                    <div class="metric-icon">${icons.type}</div>
                    <div class="metric-content">
                        <span class="metric-label">Situation Type</span>
                        <span class="metric-value text-purple">${parsedData.situation_type || 'N/A'}</span>
                    </div>
                </div>
            </div>
            
            <div class="content-cards">
                <div class="content-card full-width">
                    <div class="card-header">
                        ${icons.summary} <h3>Summary</h3>
                    </div>
                    <div class="card-body">
                        <p>${parsedData.summary || 'No summary provided.'}</p>
                    </div>
                </div>
                
                <div class="content-card">
                    <div class="card-header">
                        ${icons.action} <h3>Recommended Action</h3>
                    </div>
                    <div class="card-body">
                        <p class="action-text">${parsedData.recommended_action || 'No action recommended.'}</p>
                    </div>
                </div>
                
                <div class="content-card">
                    <div class="card-header">
                        ${icons.resources} <h3>Resources</h3>
                    </div>
                    <div class="card-body">
                        ${resourcesHtml}
                    </div>
                </div>
            </div>
        `;
        
        void aiResponse.offsetWidth;
        aiResponse.style.animation = 'animateResponse 0.6s ease-out forwards';
    }

    submitBtn.addEventListener('click', async () => {
        const text = userInput.value.trim();
        const apiKey = apiKeyInput.value.trim();
        
        hideError();
        aiResponse.style.opacity = '0';
        aiResponse.innerHTML = '';
        aiResponse.style.animation = 'none';
        
        // Validation: Empty API Key
        if (!apiKey) {
            apiKeyInput.style.animation = 'shake 0.5s';
            apiKeyInput.style.borderColor = '#ef4444';
            setTimeout(() => { 
                apiKeyInput.style.animation = ''; 
                apiKeyInput.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }, 500);
            showError("Please enter your Gemini API Key.");
            
            // Still show structured fallback
            resultSection.classList.remove('hidden');
            resultSection.style.opacity = '1';
            renderDashboard({
                risk_level: "N/A",
                urgency: "N/A",
                situation_type: "Authentication",
                summary: "API Key required. Please provide a Gemini API Key to continue.",
                recommended_action: "Enter your Gemini API key in the field above.",
                resources: ["https://aistudio.google.com/app/apikey"]
            });
            return;
        }

        // Validation: Empty Input
        if (!text) {
            userInput.style.animation = 'shake 0.5s';
            userInput.style.borderColor = '#ef4444';
            setTimeout(() => { 
                userInput.style.animation = ''; 
                userInput.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }, 500);
            showError("Please describe your situation.");
            
            // Still show structured fallback
            resultSection.classList.remove('hidden');
            resultSection.style.opacity = '1';
            renderDashboard({
                risk_level: "N/A",
                urgency: "N/A",
                situation_type: "Input Required",
                summary: "No situation was provided to analyze.",
                recommended_action: "Please specify your situation in the text area so the AI can evaluate it.",
                resources: []
            });
            return;
        }

        // --- Transition to Loading State ---
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Processing...</span>';
        
        resultSection.classList.remove('hidden');
        resultSection.style.opacity = '1';
        loader.classList.remove('hidden');

        try {
            const prompt = `You are an emergency response AI.\n\nInput: ${text}\n\nYour task:\n- Identify situation_type (medical, disaster, safety, other)\n- Assess risk_level (LOW, MEDIUM, HIGH)\n- Determine urgency (Normal, Urgent, Emergency)\n- Suggest recommended_action\n- Suggest resources (helplines, nearby help)\n- Provide a short summary\n\nReturn ONLY JSON:\n\n{\n  "situation_type": "",\n  "risk_level": "",\n  "urgency": "",\n  "recommended_action": "",\n  "resources": [],\n  "summary": ""\n}\n\nRules:\n- Be safety-first\n- If unsure -> increase risk level\n- No extra text outside JSON`;

            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        responseMimeType: "application/json"
                    }
                })
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error?.message || `API Error: ${response.status}`);
            }

            const data = await response.json();
            const jsonText = data.candidates[0].content.parts[0].text;
            const parsedData = JSON.parse(jsonText);

            loader.classList.add('hidden');
            renderDashboard(parsedData);

        } catch (error) {
            loader.classList.add('hidden');
            showError("Analysis Failed.");
            
            // AI Fallback Structured State
            renderDashboard({
                risk_level: "UNKNOWN",
                urgency: "UNKNOWN",
                situation_type: "System Error",
                summary: "The AI analysis encountered an error: " + error.message,
                recommended_action: "If you are in immediate danger, do not wait for the AI. Contact emergency services right away.",
                resources: ["911 or Local Emergency Services"]
            });
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `
                <span>Analyze Situation</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            `;
        }
    });
});
