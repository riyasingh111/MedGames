// js/game/difficulty.js

class DifficultyEngine {
    constructor() {
        this.DIFFICULTY_LEVELS = {
            EASY: 'Easy',
            BEGINNER: 'Beginner',
            INTERMEDIATE: 'Intermediate',
            ADVANCED: 'Advanced'
        };

        this.TIERS = {
            MAIN: 'main',
            BONUS: 'bonus',
            EXPERT: 'advanced'
        };

        // Term-specific progressive clinical descriptions for curated medical terms
        this.curatedClues = {
            "NEPHRON": {
                beginner: "The microscopic functional unit of the kidney responsible for filtering blood and forming urine.",
                intermediate: "The renal structure in which filtration of blood begins and the initial filtrate is formed.",
                advanced: "Within the renal cortex and medulla, this microscopic structure initiates plasma filtration before selective tubular reabsorption occurs.",
                expert: "A microscopic renal unit comprising a vascular glomerulus and specialized tubular segments that collectively regulate solute concentration and filtrate composition."
            },
            "ALVEOLUS": {
                beginner: "Tiny air sac in the lungs where gas exchange between air and blood occurs.",
                intermediate: "The terminal respiratory structure responsible for the diffusion of oxygen into pulmonary capillaries.",
                advanced: "Microscopic pulmonary sac lined by type I and type II pneumocytes facilitating gas exchange across the alveolar-capillary membrane.",
                expert: "The terminal anatomical unit of the respiratory tree where surfactant reduces surface tension to optimize partial pressure diffusion of respiratory gases."
            },
            "MYOCARDIUM": {
                beginner: "The muscular middle layer of the heart wall responsible for its pumping action.",
                intermediate: "The involuntary contractile tissue of the cardiac wall that generates systemic and pulmonary perfusion pressure.",
                advanced: "Thick cardiac muscle layer composed of branching myocytes and intercalated discs coordinating rhythmic ventricular contraction.",
                expert: "The primary striated, involuntary cardiac parenchymal layer whose syncytial electro-mechanical coupling drives stroke volume ejection."
            },
            "HEPATOCYTE": {
                beginner: "The main functional cell type of the liver, involved in metabolism and detoxification.",
                intermediate: "The primary parenchymal cell that synthesizes bile, metabolizes lipids, and detoxifies xenobiotics.",
                advanced: "Specialized epithelial liver cell arranged in cords around sinusoids, essential for glycogen storage and plasma protein synthesis.",
                expert: "The predominant hepatic parenchymal cell responsible for cytochrome P450 biotransformation, gluconeogenesis, and biliary secretion."
            },
            "NEURON": {
                beginner: "The basic nerve cell that transmits electrical and chemical signals in the body.",
                intermediate: "An excitable cell specialized for the generation and propagation of action potentials across synapses.",
                advanced: "Core cellular component of the nervous system featuring axonal projections, dendrites, and neurotransmitter vesicle release.",
                expert: "An electrochemically polarized neuroectodermal cell that integrates dendritic graded potentials to initiate voltage-gated axonal conduction."
            },
            "CEREBELLUM": {
                beginner: "The part of the brain at the back of the skull responsible for coordination and balance.",
                intermediate: "Infratentorial brain region that calibrates motor precision, posture, and vestibular equilibrium.",
                advanced: "Posterior fossa neural structure containing Purkinje cells that modulates motor timing and proprioceptive error correction.",
                expert: "A foliate hindbrain structure that compares efference motor copies with peripheral proprioceptive afferents to refine voluntary movement."
            },
            "PERICARDIUM": {
                beginner: "The double-layered membranous sac that encloses the heart.",
                intermediate: "Fibroserous envelope surrounding the cardiac silhouette that reduces friction during the cardiac cycle.",
                advanced: "Dual-layered sac consisting of an outer fibrous layer and inner serous membrane secreting lubricating fluid into its cavity.",
                expert: "The protective fibroelastic cardiac covering whose parietal and visceral serous layers maintain pericardial fluid dynamics."
            },
            "DIAPHRAGM": {
                beginner: "The dome-shaped muscle beneath the lungs that drives the process of breathing.",
                intermediate: "The primary musculotendinous partition between the thoracic and abdominal cavities driving negative-pressure ventilation.",
                advanced: "Skeletal muscle innervated by the phrenic nerves (C3-C5) whose downward contraction expands intrathoracic volume.",
                expert: "The primary inspiratory musculotendinous septum whose cyclic depression generates the transpulmonary pressure gradient for tidal airflow."
            },
            "OSTEOPOROSIS": {
                beginner: "A medical condition in which bones become brittle and fragile from loss of tissue.",
                intermediate: "Systemic skeletal disorder characterized by low bone mass and microarchitectural deterioration of osseous tissue.",
                advanced: "Pathology resulting from osteoclastic bone resorption exceeding osteoblastic matrix synthesis, leading to heightened fracture susceptibility.",
                expert: "A metabolic skeletal disorder marked by a T-score of -2.5 or lower due to chronic imbalance in osteoclast-osteoblast coupling."
            },
            "ATHEROSCLEROSIS": {
                beginner: "The buildup of fats, cholesterol, and other substances in and on the artery walls.",
                intermediate: "Chronic vascular disease involving lipid accumulation and fibrofatty plaque formation in arterial tunica intima.",
                advanced: "Inflammatory vascular pathology marked by endothelial dysfunction, LDL oxidation, and macrophage foam cell infiltration.",
                expert: "A progressive fibroproliferative arterial disease where subendothelial lipid retention triggers atheromatous plaque and luminal stenosis."
            }
        };
    }

    /**
     * Resolves the difficulty tier based on the 4 progressive levels:
     * Level 1: Beginner (Easy)
     * Level 2: Intermediate
     * Level 3: Advanced
     * Level 4: Expert (Medical Expert)
     */
    getClueDifficulty(levelNumber) {
        const lvl = parseInt(levelNumber, 10) || 1;
        if (lvl <= 10) return "beginner";
        if (lvl <= 16) return "intermediate";
        if (lvl <= 21) return "advanced";
        return "expert";
    }

    /**
     * Returns visual indicator metadata (label, dots, color classes) for 4 levels
     */
    getDifficultyBadge(levelNumber) {
        const diff = this.getClueDifficulty(levelNumber);
        switch (diff) {
            case 'beginner':
                return { label: 'Easy', dots: '●', level: 1, colorClass: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
            case 'intermediate':
                return { label: 'Intermediate', dots: '●●', level: 2, colorClass: 'text-sky-600 bg-sky-50 border-sky-200' };
            case 'advanced':
                return { label: 'Advanced', dots: '●●●', level: 3, colorClass: 'text-amber-600 bg-amber-50 border-amber-200' };
            case 'expert':
            default:
                return { label: 'Medical Expert', dots: '●●●●', level: 4, colorClass: 'text-purple-600 bg-purple-50 border-purple-200' };
        }
    }



    /**
     * Cleans text to avoid giving away the exact answer in the clue
     */
    sanitizeClueKeywords(clueText, termName) {
        if (!clueText || !termName) return clueText || '';
        let cleaned = clueText;
        
        // Remove direct mentions of term (case insensitive)
        const regex = new RegExp(`\\b${termName}\\b`, 'gi');
        cleaned = cleaned.replace(regex, 'this structure');
        
        // Clean leading/trailing artifacts
        cleaned = cleaned.replace(/^[\s\-–—:]+/, '').trim();
        if (cleaned.length > 0) {
            cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        }
        return cleaned;
    }

    /**
     * Generates or retrieves progressively complex medical clues without changing expected answer
     */
    getClueForTerm(termObj, levelNumber) {
        if (!termObj) return '';
        const normalized = (termObj.normalizedTerm || termObj.term || '').toUpperCase();
        const diff = this.getClueDifficulty(levelNumber);

        // 1. Prioritize dynamic database/API clue from SQL Server
        let baseDef = window.cleanClueText 
            ? window.cleanClueText(termObj.hint || termObj.definition || termObj.rawDefinition || '') 
            : (termObj.hint || termObj.definition || '');
            
        baseDef = this.sanitizeClueKeywords(baseDef, termObj.displayTerm || normalized);

        if (baseDef && baseDef.trim().length > 0) {
            return baseDef;
        }

        // Fallback to curated library if no database hint is present
        if (this.curatedClues[normalized] && this.curatedClues[normalized][diff]) {
            return this.curatedClues[normalized][diff];
        }

        return baseDef;
    }

    /**
     * Transforms medical definitions into increasingly clinical, functional, or pathophysiological statements
     */
    transformDefinitionForDifficulty(baseDef, termObj, difficulty) {
        const cat = (termObj.category || '').toLowerCase();
        let transformed = baseDef;

        // Strip simple introductory phrases ("The...", "A...", "An...")
        let core = baseDef.replace(/^(The|A|An)\s+/i, '');
        core = core.charAt(0).toLowerCase() + core.slice(1);

        if (difficulty === 'intermediate') {
            // Focus on physiological / functional descriptions
            if (cat.includes('anat') || cat.includes('cardio') || cat.includes('neur')) {
                transformed = `Anatomical structure functioning as ${core}`;
            } else if (cat.includes('dis') || cat.includes('cond') || cat.includes('path')) {
                transformed = `Clinical condition characterized by ${core}`;
            } else if (cat.includes('drug') || cat.includes('pharm')) {
                transformed = `Pharmacological agent indicated for ${core}`;
            } else if (cat.includes('proc')) {
                transformed = `Diagnostic or surgical procedure involving ${core}`;
            } else {
                transformed = `Medical entity recognized by ${core}`;
            }
        } else if (difficulty === 'advanced') {
            // Focus on clinical / contextual descriptions with heightened terminology
            if (cat.includes('anat') || cat.includes('cardio') || cat.includes('neur')) {
                transformed = `Within human physiological systems, this specialized anatomical component operates as ${core}`;
            } else if (cat.includes('dis') || cat.includes('cond') || cat.includes('path')) {
                transformed = `Pathophysiological presentation manifested clinically by ${core}`;
            } else if (cat.includes('drug') || cat.includes('pharm')) {
                transformed = `Therapeutic substance whose mechanism of action relates to ${core}`;
            } else if (cat.includes('proc')) {
                transformed = `Clinical intervention systematically performed for ${core}`;
            } else {
                transformed = `Healthcare concept formally identified as ${core}`;
            }
        } else {
            // Expert: High-complexity clinical reasoning descriptions
            if (cat.includes('anat') || cat.includes('cardio') || cat.includes('neur')) {
                transformed = `Specialized anatomical structure characterized by histological and physiological differentiation mediating ${core}`;
            } else if (cat.includes('dis') || cat.includes('cond') || cat.includes('path')) {
                transformed = `Distinct pathological entity involving cellular and systemic deregulation presenting with ${core}`;
            } else if (cat.includes('drug') || cat.includes('pharm')) {
                transformed = `Pharmacodynamic agent modulating biochemical pathways to address ${core}`;
            } else if (cat.includes('proc')) {
                transformed = `Standardized clinical protocol indicated in healthcare management for ${core}`;
            } else {
                transformed = `Specific clinical terminology established to describe ${core}`;
            }
        }

        // Clean up punctuation and ensure proper capitalization
        transformed = transformed.trim();
        if (!transformed.endsWith('.')) transformed += '.';
        transformed = transformed.charAt(0).toUpperCase() + transformed.slice(1);

        return this.sanitizeClueKeywords(transformed, termObj.displayTerm || termObj.normalizedTerm);
    }

    /**
     * Hint provider: Returns the simpler direct definition
     */
    getHintForTerm(termObj) {
        if (!termObj) return '';
        const norm = (termObj.normalizedTerm || '').toUpperCase();
        if (this.curatedClues[norm] && this.curatedClues[norm].beginner) {
            return this.curatedClues[norm].beginner;
        }
        return window.cleanClueText 
            ? window.cleanClueText(termObj.definition || termObj.rawDefinition || '')
            : (termObj.definition || '');
    }

    /**
     * Calculates a deterministic complexity score (1-100)
     */
    calculateComplexity(termObj) {
        let score = 0;
        const normTerm = termObj.normalizedTerm || termObj.term || '';
        const len = normTerm.length;

        // 1. Length contribution (Base score)
        if (len <= 4) score += 10;
        else if (len <= 6) score += 30;
        else if (len <= 9) score += 50;
        else score += 70;

        // 2. Character complexity
        const rareLetters = ['X', 'Z', 'Q', 'Y', 'V', 'K', 'J'];
        let rareCount = 0;
        for (const char of normTerm) {
            if (rareLetters.includes(char)) rareCount++;
        }
        score += (rareCount * 5);

        // 3. Multi-word / hyphenated term complexity
        if (termObj.displayTerm && (termObj.displayTerm.includes(' ') || termObj.displayTerm.includes('-'))) {
            score += 15;
        }

        // 4. Numeric complexity
        if (termObj.displayTerm && /\d/.test(termObj.displayTerm)) {
            score += 10;
        }

        // 5. Categorical inherent complexity
        const advancedCategories = ['Genetics', 'Pathology', 'Microbiology', 'Pharmacology'];
        if (advancedCategories.includes(termObj.category)) {
            score += 10;
        }

        return Math.min(score, 100);
    }

    /**
     * Map complexity score to a human-readable difficulty
     */
    assignDifficulty(termObj) {
        if (termObj.difficulty && [
            this.DIFFICULTY_LEVELS.EASY,
            this.DIFFICULTY_LEVELS.BEGINNER,
            this.DIFFICULTY_LEVELS.INTERMEDIATE,
            this.DIFFICULTY_LEVELS.ADVANCED
        ].includes(termObj.difficulty)) {
            return termObj;
        }
        const complexity = this.calculateComplexity(termObj);
        let diffLabel;

        if (complexity < 25) {
            diffLabel = this.DIFFICULTY_LEVELS.EASY;
        } else if (complexity < 50) {
            diffLabel = this.DIFFICULTY_LEVELS.BEGINNER;
        } else if (complexity < 70) {
            diffLabel = this.DIFFICULTY_LEVELS.INTERMEDIATE;
        } else {
            diffLabel = this.DIFFICULTY_LEVELS.ADVANCED;
        }

        termObj.difficulty = diffLabel;
        termObj.complexityScore = complexity;
        
        return termObj;
    }

    /**
     * Sort terms by complexity ascending
     */
    sortTermsByComplexity(termsArray) {
        return termsArray.sort((a, b) => {
            const scoreA = a.complexityScore || this.calculateComplexity(a);
            const scoreB = b.complexityScore || this.calculateComplexity(b);
            return scoreA - scoreB;
        });
    }
}

window.difficultyEngine = new DifficultyEngine();
