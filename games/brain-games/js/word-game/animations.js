// js/animations.js

class AnimationEngine {
    constructor() {
        this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        
        // Listen for changes
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => {
            this.prefersReducedMotion = e.matches;
        });
    }

    // Parallax effect for 3D Hero Object
    initParallax(containerElement, targetElement, maxRotationX = 5, maxRotationY = 7) {
        if (!containerElement || !targetElement || this.prefersReducedMotion) return;

        let mouseX = 0;
        let mouseY = 0;
        let targetX = 0;
        let targetY = 0;
        let isHovering = false;

        containerElement.addEventListener('mousemove', (e) => {
            isHovering = true;
            const rect = containerElement.getBoundingClientRect();
            // Normalize to -1 to 1
            const x = (e.clientX - rect.left) / rect.width * 2 - 1;
            const y = (e.clientY - rect.top) / rect.height * 2 - 1;
            
            targetX = x * maxRotationY;
            targetY = -y * maxRotationX;
        });

        containerElement.addEventListener('mouseleave', () => {
            isHovering = false;
            targetX = 0;
            targetY = 0;
        });

        const animate = () => {
            // Lerp for smooth movement
            mouseX += (targetX - mouseX) * 0.1;
            mouseY += (targetY - mouseY) * 0.1;

            if (isHovering || Math.abs(targetX - mouseX) > 0.01 || Math.abs(targetY - mouseY) > 0.01) {
                targetElement.style.transform = `rotateY(${mouseX}deg) rotateX(${mouseY}deg)`;
            } else {
                targetElement.style.transform = ''; // Clear inline transform when idle for css animation
            }
            requestAnimationFrame(animate);
        };

        animate();
    }

    // 3D Tilt for Interactive Cards
    initCardTilt(cards) {
        if (this.prefersReducedMotion || !cards) return;

        cards.forEach(card => {
            card.style.transformStyle = "preserve-3d";
            card.parentElement.style.perspective = "1000px";
            card.style.transition = "transform 0.1s ease-out"; // slightly smooth

            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width * 2 - 1;
                const y = (e.clientY - rect.top) / rect.height * 2 - 1;

                // Subtle rotation: Max 4 degrees
                const rotateY = x * 4;
                const rotateX = -y * 4;

                card.style.transform = `rotateY(${rotateY}deg) rotateX(${rotateX}deg) translateZ(5px)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transition = "transform 0.4s ease-out"; // smooth return
                card.style.transform = `rotateY(0deg) rotateX(0deg) translateZ(0px)`;
                setTimeout(() => {
                    card.style.transition = "transform 0.1s ease-out";
                }, 400);
            });
        });
    }

    // Floating Medical Terms in Hero
    initFloatingTerms(container, terms) {
        if (!container || !terms || terms.length === 0 || this.prefersReducedMotion) return;
        
        container.innerHTML = '';
        
        terms.forEach((term, index) => {
            const el = document.createElement('div');
            el.className = 'absolute font-heading font-black text-xs md:text-sm text-primary-light opacity-60 pointer-events-none drop-shadow-md';
            el.textContent = term.toUpperCase();
            
            // Randomize position within reasonable bounds
            const top = 10 + Math.random() * 80;
            const left = 5 + Math.random() * 80;
            
            // Avoid exact center where 3D object is
            let adjustedLeft = left;
            if (left > 30 && left < 70 && top > 30 && top < 70) {
                adjustedLeft = left < 50 ? left - 30 : left + 30;
            }

            el.style.top = `${top}%`;
            el.style.left = `${adjustedLeft}%`;
            
            // Randomize animation params
            const duration = 4 + Math.random() * 4;
            const delay = Math.random() * -5;
            // Standard float up and down via css
            el.style.animation = `float ${duration}s ease-in-out ${delay}s infinite`;
            
            container.appendChild(el);
        });
    }

    // XP/Score Counter Animation
    animateScore(element, start, end, duration = 1000) {
        if (!element) return;
        
        if (this.prefersReducedMotion || start === end) {
            element.textContent = end.toLocaleString() + ' XP';
            return;
        }

        const startTime = performance.now();
        
        const updateCounter = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Ease out quad
            const easeProgress = 1 - (1 - progress) * (1 - progress);
            const currentVal = Math.floor(start + (end - start) * easeProgress);
            
            element.textContent = currentVal.toLocaleString() + ' XP';
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                element.textContent = end.toLocaleString() + ' XP';
            }
        };
        
        requestAnimationFrame(updateCounter);
    }
    
    // Create +XP float animation
    showFloatingXP(container, amount) {
        if (!container || this.prefersReducedMotion) return;
        
        const el = document.createElement('div');
        el.className = 'absolute text-success font-black text-xl z-50 pointer-events-none drop-shadow-md animate-float-up';
        el.textContent = `+${amount} XP`;
        el.style.left = '50%';
        el.style.bottom = '100%';
        el.style.transform = 'translateX(-50%)';
        
        container.appendChild(el);
        
        setTimeout(() => {
            if (container.contains(el)) container.removeChild(el);
        }, 1100);
    }

    // Particle Burst
    initParticleSystem(containerElement) {
        if (!containerElement || this.prefersReducedMotion) return;
        
        const numParticles = 20;
        const colors = ['#008CFF', '#00C853', '#FFD700', '#FF9100'];
        
        for (let i = 0; i < numParticles; i++) {
            const particle = document.createElement('div');
            particle.className = 'absolute rounded-full pointer-events-none';
            
            const size = 4 + Math.random() * 6;
            particle.style.width = `${size}px`;
            particle.style.height = `${size}px`;
            particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            particle.style.left = '50%';
            particle.style.top = '50%';
            
            containerElement.appendChild(particle);
            
            const angle = Math.random() * Math.PI * 2;
            const velocity = 50 + Math.random() * 100;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            
            particle.animate([
                { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
            ], {
                duration: 600 + Math.random() * 400,
                easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
                fill: 'forwards'
            });
            
            setTimeout(() => {
                if (containerElement.contains(particle)) {
                    containerElement.removeChild(particle);
                }
            }, 1000);
        }
    }
}

window.animations = new AnimationEngine();
