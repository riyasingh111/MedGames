// js/game/puzzle-generator.js

class PuzzleGenerator {
    constructor() {
        this.workspaceSize = 50;
    }

    generateCrossword(mainWords) {
        let bestGrid = null;
        let bestScore = -99999;

        for (let i = 0; i < 300; i++) {
            const words = [...mainWords].sort(() => Math.random() - 0.5);
            words.sort((a, b) => {
                if (a.length > b.length && Math.random() > 0.3) return -1;
                return 0;
            });

            const initialDir = (i % 2 === 0) ? 'horizontal' : 'vertical';
            const result = this._attemptPlacement(words, initialDir);
            if (result) {
                // Calculate tight bounding box of placed cells
                let minX = this.workspaceSize, maxX = 0, minY = this.workspaceSize, maxY = 0;
                for (let y = 0; y < this.workspaceSize; y++) {
                    for (let x = 0; x < this.workspaceSize; x++) {
                        if (result.grid[y][x] !== null) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                const width = maxX >= minX ? maxX - minX + 1 : 0;
                const height = maxY >= minY ? maxY - minY + 1 : 0;
                const maxDim = Math.max(width, height);
                const aspectSkew = Math.abs(width - height);

                // Heavy penalty for layouts that exceed 8 in any dimension (target 6-8 for common cell size)
                let sizePenalty = 0;
                if (maxDim > 7) {
                    sizePenalty += (maxDim - 7) * 90;
                }
                if (maxDim > 8) {
                    sizePenalty += (maxDim - 8) * 350;
                }
                sizePenalty += aspectSkew * 25;

                const compactnessBonus = maxDim <= 7 ? 80 : (maxDim <= 8 ? 40 : 0);
                const score = (result.intersections * 75) + compactnessBonus - (result.deferredCount * 450) - sizePenalty;
                if (score > bestScore) {
                    bestGrid = result;
                    bestScore = score;
                }
            }
        }

        if (bestGrid) {
            return this._cropGrid(bestGrid);
        }

        return this._generateFallbackGrid(mainWords);
    }

    _attemptPlacement(words, initialDirection = 'horizontal') {
        const grid = Array(this.workspaceSize).fill(null).map(() => Array(this.workspaceSize).fill(null));
        const placements = [];
        let intersections = 0;
        const deferredWords = [];

        // Place first word in the middle (horizontal or vertical)
        const firstWord = words[0];
        const isHoriz = initialDirection === 'horizontal';
        const startX = isHoriz ? Math.floor((this.workspaceSize - firstWord.length) / 2) : Math.floor(this.workspaceSize / 2);
        const startY = isHoriz ? Math.floor(this.workspaceSize / 2) : Math.floor((this.workspaceSize - firstWord.length) / 2);

        this._placeWordInGrid(grid, firstWord, startX, startY, initialDirection);
        placements.push({
            wordObj: firstWord,
            x: startX,
            y: startY,
            direction: initialDirection
        });

        // Attempt to place remaining words
        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const placement = this._findBestPlacement(grid, word, placements);
            
            if (placement) {
                this._placeWordInGrid(grid, word, placement.x, placement.y, placement.direction);
                placements.push({
                    wordObj: word,
                    x: placement.x,
                    y: placement.y,
                    direction: placement.direction
                });
                intersections++;
            } else {
                deferredWords.push(word);
            }
        }

        // Place deferred words floating in empty spaces
        for (const word of deferredWords) {
            const floatingPlacement = this._findFloatingPlacement(grid, word);
            if (floatingPlacement) {
                this._placeWordInGrid(grid, word, floatingPlacement.x, floatingPlacement.y, floatingPlacement.direction);
                placements.push({
                    wordObj: word,
                    x: floatingPlacement.x,
                    y: floatingPlacement.y,
                    direction: floatingPlacement.direction
                });
            } else {
                return null;
            }
        }

        return { grid, placements, intersections, deferredCount: deferredWords.length };
    }

    _cropGrid(puzzleData) {
        let minX = this.workspaceSize;
        let minY = this.workspaceSize;
        let maxX = 0;
        let maxY = 0;

        // Find bounding box
        for (let y = 0; y < this.workspaceSize; y++) {
            for (let x = 0; x < this.workspaceSize; x++) {
                if (puzzleData.grid[y][x] !== null) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        // Add 1 cell padding
        minX = Math.max(0, minX - 1);
        minY = Math.max(0, minY - 1);
        maxX = Math.min(this.workspaceSize - 1, maxX + 1);
        maxY = Math.min(this.workspaceSize - 1, maxY + 1);

        const width = maxX - minX + 1;
        const height = maxY - minY + 1;
        
        // We need a square grid for the UI layout (or at least handle non-square)
        // The current UI assumes this.gridSize is used for columns: gridTemplateColumns = repeat(${this.gridSize}, 1fr)
        // So let's make it square
        const size = Math.max(width, height);
        
        const croppedGrid = Array(size).fill(null).map(() => Array(size).fill(null));
        
        // Center the crop inside the square
        const offsetX = Math.floor((size - width) / 2);
        const offsetY = Math.floor((size - height) / 2);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                croppedGrid[y + offsetY][x + offsetX] = puzzleData.grid[minY + y][minX + x];
            }
        }

        // Adjust placements
        const newPlacements = puzzleData.placements.map(p => ({
            ...p,
            x: p.x - minX + offsetX,
            y: p.y - minY + offsetY
        }));

        return {
            grid: croppedGrid,
            placements: newPlacements,
            intersections: puzzleData.intersections,
            deferredCount: puzzleData.deferredCount || 0
        };
    }

    _findFloatingPlacement(grid, wordObj) {
        const word = wordObj.normalizedTerm;
        const validPlacements = [];
        const centerX = Math.floor(this.workspaceSize / 2);
        const centerY = Math.floor(this.workspaceSize / 2);

        for (let y = 0; y < this.workspaceSize; y++) {
            for (let x = 0; x < this.workspaceSize; x++) {
                if (this._canPlace(grid, word, x, y, 'horizontal')) {
                    // Calculate distance to center
                    const dist = Math.abs(x - centerX) + Math.abs(y - centerY);
                    validPlacements.push({ x, y, direction: 'horizontal', dist });
                }
                if (this._canPlace(grid, word, x, y, 'vertical')) {
                    const dist = Math.abs(x - centerX) + Math.abs(y - centerY);
                    validPlacements.push({ x, y, direction: 'vertical', dist });
                }
            }
        }

        if (validPlacements.length > 0) {
            // Sort by distance to center so they cluster tightly around the main words
            validPlacements.sort((a, b) => a.dist - b.dist);
            // Pick randomly from the top 3 closest spots to give a varied but tight pattern
            const topN = Math.min(3, validPlacements.length);
            return validPlacements[Math.floor(Math.random() * topN)];
        }
        return null;
    }

    _findBestPlacement(grid, wordObj, existingPlacements) {
        const word = wordObj.normalizedTerm;
        const validPlacements = [];

        // Check intersections with existing letters
        for (let y = 0; y < this.workspaceSize; y++) {
            for (let x = 0; x < this.workspaceSize; x++) {
                if (grid[y][x] !== null) {
                    const char = grid[y][x];
                    const indices = [];
                    for (let i = 0; i < word.length; i++) {
                        if (word[i] === char) indices.push(i);
                    }

                    for (const matchIndex of indices) {
                        // Try Horizontal
                        const hX = x - matchIndex;
                        const hY = y;
                        if (this._canPlace(grid, word, hX, hY, 'horizontal')) {
                            validPlacements.push({ x: hX, y: hY, direction: 'horizontal' });
                        }

                        // Try Vertical
                        const vX = x;
                        const vY = y - matchIndex;
                        if (this._canPlace(grid, word, vX, vY, 'vertical')) {
                            validPlacements.push({ x: vX, y: vY, direction: 'vertical' });
                        }
                    }
                }
            }
        }

        if (validPlacements.length > 0) {
            // Find current bounding box of existing placements
            let curMinX = this.workspaceSize, curMaxX = 0, curMinY = this.workspaceSize, curMaxY = 0;
            if (Array.isArray(existingPlacements) && existingPlacements.length > 0) {
                existingPlacements.forEach(ep => {
                    const len = ep.wordObj.length || ep.wordObj.normalizedTerm.length;
                    curMinX = Math.min(curMinX, ep.x);
                    curMinY = Math.min(curMinY, ep.y);
                    curMaxX = Math.max(curMaxX, ep.direction === 'horizontal' ? ep.x + len - 1 : ep.x);
                    curMaxY = Math.max(curMaxY, ep.direction === 'vertical' ? ep.y + len - 1 : ep.y);
                });
            } else {
                curMinX = Math.floor(this.workspaceSize / 2);
                curMaxX = curMinX;
                curMinY = Math.floor(this.workspaceSize / 2);
                curMaxY = curMinY;
            }

            const centerX = Math.floor(this.workspaceSize / 2);
            const centerY = Math.floor(this.workspaceSize / 2);

            validPlacements.forEach(p => {
                const endX = p.direction === 'horizontal' ? p.x + word.length - 1 : p.x;
                const endY = p.direction === 'vertical' ? p.y + word.length - 1 : p.y;
                const midX = (p.x + endX) / 2;
                const midY = (p.y + endY) / 2;
                p.dist = Math.abs(midX - centerX) + Math.abs(midY - centerY);

                const newMinX = Math.min(curMinX, p.x);
                const newMaxX = Math.max(curMaxX, endX);
                const newMinY = Math.min(curMinY, p.y);
                const newMaxY = Math.max(curMaxY, endY);
                const newW = newMaxX - newMinX + 1;
                const newH = newMaxY - newMinY + 1;
                const maxDim = Math.max(newW, newH);
                const skew = Math.abs(newW - newH);

                // Prefer placements that stay within a compact 7-8 grid area
                p.fitScore = (maxDim <= 8 ? 200 : 0) - (maxDim > 8 ? (maxDim - 8) * 80 : 0) - (skew * 8) - (p.dist * 2);
            });

            validPlacements.sort((a, b) => b.fitScore - a.fitScore);
            const topN = Math.min(3, validPlacements.length);
            return validPlacements[Math.floor(Math.random() * topN)];
        }
        return null;
    }

    _canPlace(grid, word, x, y, direction) {
        if (direction === 'horizontal') {
            if (x < 0 || x + word.length > this.workspaceSize) return false;
            
            // Check before and after word for spaces
            if (x > 0 && grid[y][x-1] !== null) return false;
            if (x + word.length < this.workspaceSize && grid[y][x + word.length] !== null) return false;

            for (let i = 0; i < word.length; i++) {
                const cell = grid[y][x + i];
                if (cell !== null && cell !== word[i]) return false; // Collision
                
                // If it's a new letter, check above and below to prevent accidental adjacency
                if (cell === null) {
                    if (y > 0 && grid[y-1][x+i] !== null) return false;
                    if (y < this.workspaceSize - 1 && grid[y+1][x+i] !== null) return false;
                }
            }
        } else {
            if (y < 0 || y + word.length > this.workspaceSize) return false;
            
            if (y > 0 && grid[y-1][x] !== null) return false;
            if (y + word.length < this.workspaceSize && grid[y + word.length][x] !== null) return false;

            for (let i = 0; i < word.length; i++) {
                const cell = grid[y + i][x];
                if (cell !== null && cell !== word[i]) return false;
                
                if (cell === null) {
                    if (x > 0 && grid[y+i][x-1] !== null) return false;
                    if (x < this.workspaceSize - 1 && grid[y+i][x+1] !== null) return false;
                }
            }
        }
        return true;
    }

    _placeWordInGrid(grid, wordObj, x, y, direction) {
        const word = wordObj.normalizedTerm;
        for (let i = 0; i < word.length; i++) {
            if (direction === 'horizontal') {
                grid[y][x + i] = word[i];
            } else {
                grid[y + i][x] = word[i];
            }
        }
    }

    _generateFallbackGrid(words) {
        const grid = Array(this.workspaceSize).fill(null).map(() => Array(this.workspaceSize).fill(null));
        const placements = [];
        
        const maxLen = Math.max(...words.map(w => (w.normalizedTerm || '').length), 5);
        let currentY = 0;

        for (const wordObj of words) {
            if (currentY >= this.workspaceSize) break;
            const wLen = (wordObj.normalizedTerm || '').length;
            const startX = Math.max(0, Math.floor((maxLen - wLen) / 2));
            
            this._placeWordInGrid(grid, wordObj, startX, currentY, 'horizontal');
            placements.push({
                wordObj: wordObj,
                x: startX,
                y: currentY,
                direction: 'horizontal'
            });
            currentY += 2; // Clean 1 empty row separation
        }

        return this._cropGrid({ grid, placements, intersections: 0, fallback: true });
    }
}

window.puzzleGenerator = new PuzzleGenerator();
