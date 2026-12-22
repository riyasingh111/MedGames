/* Ensures Tailwind CDN + MedWord theme without blocking first paint.
   Called from Scripts (after body) so the boot loader is already visible. */
(function ensureMedWordTailwind() {
    if (document.querySelector('script[src*="cdn.tailwindcss.com"]')) return;

    window.tailwind = window.tailwind || {};
    window.tailwind.config = {
        darkMode: 'class',
        theme: {
            extend: {
                colors: {
                    primary: '#008BCB',
                    'primary-dark': '#006F9E',
                    'primary-light': '#33A2D5',
                    secondary: '#00A6D6',
                    'secondary-dark': '#0085AB',
                    'dark-blue': '#005A7A',
                    'dark-neutral': '#333333',
                    accent: '#00A6D6',
                    success: '#10B981',
                    warning: '#F59E0B',
                    error: '#EF4444',
                    background: '#EAF7FB',
                    surface: '#FFFFFF',
                    'surface-variant': '#D6EDF5',
                    'on-surface': '#005A7A',
                    'on-surface-variant': '#5A7184',
                    'on-primary': '#FFFFFF'
                },
                fontFamily: {
                    heading: ['Outfit', 'Georgia', 'serif'],
                    gameplay: ['Nunito', 'sans-serif'],
                    display: ['Outfit', 'sans-serif'],
                    body: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
                }
            }
        }
    };

    var s = document.createElement('script');
    s.src = 'https://cdn.tailwindcss.com?plugins=forms,container-queries';
    s.async = true;
    document.head.appendChild(s);
})();
