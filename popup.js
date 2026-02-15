const chromeAPI = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) ? chrome : {
    storage: {
        local: {
            get: (key, cb) => cb({ [key]: localStorage.getItem(key) }),
            set: (obj) => Object.keys(obj).forEach(k => localStorage.setItem(k, obj[k]))
        }
    },
    runtime: { lastError: null }
};

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('refresh').addEventListener('click', scanEnvironment);

    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = e.target.getAttribute('data-target');
            const text = document.getElementById(targetId).textContent;
            navigator.clipboard.writeText(text);
            const originalText = e.target.textContent;
            e.target.textContent = "COPIED!";
            setTimeout(() => { e.target.textContent = originalText; }, 1000);
        });
    });

    async function scanEnvironment() {
        const statusDiv = document.getElementById('status');
        statusDiv.textContent = "SCANNING...";
        statusDiv.style.color = "#f1c40f";

        try {
            // 1. Fetch from Cloudflare (Primary IP Check)
            const cfResponse = await fetch('https://www.cloudflare.com/cdn-cgi/trace');
            const cfText = await cfResponse.text();
            const cfData = {};
            cfText.split('\n').forEach(line => {
                const [key, value] = line.split('=');
                if (key) cfData[key] = value;
            });

            // 2. Fetch from ipapi.co (Global Geo Data)
            const response = await fetch('https://ipapi.co/json/'); 
            const data = await response.json();

            if (!data.error) {
                // Use Cloudflare IP for precision, fallback to ipapi
                document.getElementById('ip').textContent = cfData.ip || data.ip;
                document.getElementById('zip').textContent = data.postal || "N/A";
                document.getElementById('city-reg').textContent = `${data.city}, ${data.region}`;
                
                if(document.getElementById('timezone')) {
                    document.getElementById('timezone').textContent = data.timezone;
                }

                // --- GLOBAL STREET GENERATOR ---
                const country = data.country_code; 
                let streetPrefix = "";
                let streetSuffix = "St"; 
                let streetNames = ["Main", "Central", "Park", "High", "Victory", "Market"];

                if (['MX', 'ES', 'AR'].includes(country)) {
                    streetPrefix = "Calle ";
                    streetNames = ["Juárez", "Hidalgo", "Mayor", "Real"];
                    streetSuffix = "";
                } else if (country === 'GB') {
                    streetSuffix = "Rd";
                    streetNames = ["London", "Church", "High", "Station"];
                } else if (country === 'FR') {
                    streetPrefix = "Rue ";
                    streetNames = ["de la Paix", "Victor Hugo", "de Rivoli"];
                    streetSuffix = "";
                } else if (country === 'DE') {
                    streetSuffix = "straße";
                    streetNames = ["Haupt", "Bahnhof", "Schiller"];
                }

                const name = streetNames[Math.floor(Math.random() * streetNames.length)];
                const houseNum = Math.floor(Math.random() * 150) + 1;
                
                const fullAddress = streetPrefix ? `${streetPrefix}${name} ${houseNum}` : `${houseNum} ${name} ${streetSuffix}`;
                document.getElementById('street').textContent = fullAddress;
            }

            // --- HARDWARE / RESOLUTION ---
            const browser = navigator.userAgent.includes("Kiwi") ? "Kiwi Android" : "Chromium Desktop";
            document.getElementById('browser').textContent = browser;
            document.getElementById('res').textContent = `${window.screen.width} x ${window.screen.height}`;

            statusDiv.textContent = "SYSTEM STATUS: [SECURE]";
            statusDiv.style.color = "#2ecc71";

        } catch (error) {
            statusDiv.textContent = "ERROR: CHECK PROXY/RDP";
            statusDiv.style.color = "#e74c3c";
        }
    }

    scanEnvironment();
});
