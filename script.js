// Add event listeners for '+' button and input box
window.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('addMagnetBtn');
    const inputOverlay = document.getElementById('inputOverlay');
    const input = document.getElementById('magnetInput');
    const btn = document.getElementById('magnetInputBtn');

    if (addBtn && inputOverlay && input && btn) {
        addBtn.addEventListener('click', () => {
            inputOverlay.style.display = 'flex';
            setTimeout(() => input.focus(), 100);
        });
        inputOverlay.addEventListener('click', (e) => {
            if (e.target === inputOverlay) {
                inputOverlay.style.display = 'none';
            }
        });
        btn.addEventListener('click', () => {
            addMagnetsFromInput(input.value);
            input.value = '';
            inputOverlay.style.display = 'none';
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                addMagnetsFromInput(input.value);
                input.value = '';
                inputOverlay.style.display = 'none';
            }
        });
    }
});

function addMagnetsFromInput(sentence) {
    if (!sentence.trim()) return;
    const wordList = sentence.trim().split(/\s+/);
    for (let word of wordList) {
        if (word) {
            // Place new magnets randomly in the middle third of the canvas
            let randomX = random(width * 0.2, width * 0.8 - 100);
            let randomY = random(height * 0.2, height * 0.8);
            words.push(new Word(word, randomX, randomY, 'custom'));
        }
    }
}
function mousePressed() {
    if (showingOverlay) {
        // Handle overlay word dragging
        for (let i = overlayWords.length - 1; i >= 0; i--) {
            if (overlayWords[i].isMouseOver()) {
                overlayDragging = overlayWords[i];
                overlayDragging.startDrag();
                // Move dragged word to end of array (top layer)
                overlayWords.splice(i, 1);
                overlayWords.push(overlayDragging);
                break;
            }
        }
    } else {
        // Handle main page word dragging
        for (let i = words.length - 1; i >= 0; i--) {
            if (words[i].isMouseOver() && !words[i].isFalling) {
                dragging = words[i];
                dragging.startDrag();
                // Move dragged word to end of array (top layer)
                words.splice(i, 1);
                words.push(dragging);
                break;
            }
        }
    }
}
let csvData = [];
let words = [];
let dragging = null;
let csvLoaded = false;


let overlayWords = [];
let overlayDragging = null;
let overlayCanvas;
let mainCanvas;
let showingOverlay = true;


let overlayFalling = false;
let overlayFallIndex = 0;
let overlayFallDelay = 400;

function openMainPage() {
    if (overlayFalling) return;
    overlayFalling = true;
    overlayFallIndex = 0;
    fallNextOverlayWord();
}

function fallNextOverlayWord() {
    if (overlayFallIndex < overlayWords.length) {
        const magnetFallingSound = document.getElementById('magnetFalling');
        magnetFallingSound.play().catch(error => {
            console.log('Magnet falling sound play failed:', error);
        });
        
        magnetFallingSound.loop = false;
        overlayWords[overlayFallIndex].isFalling = true;
        overlayWords[overlayFallIndex].fallSpeed = 0;
        overlayFallIndex++;
        setTimeout(fallNextOverlayWord, overlayFallDelay);
    } else {
        waitForOverlayWordsToDisappear();
    }
}

function waitForOverlayWordsToDisappear() {
    if (overlayWords.some(w => w.opacity > 0)) {
        setTimeout(waitForOverlayWordsToDisappear, 100);
    } else {
        document.getElementById('overlay').classList.add('hidden');
        showingOverlay = false;
        const fridgeHum = document.getElementById('fridgeHum');
        fridgeHum.play().catch(error => {
            console.log('Audio play failed:', error);
        });
        overlayCanvas.remove();
        mainCanvas = createCanvas(windowWidth, windowHeight);
        mainCanvas.parent(document.body);
        textSize(14);
        textFont('Times New Roman, monospace');
        loadCSV();
        // Show '+' button
        const addBtn = document.getElementById('addMagnetBtn');
        if (addBtn) addBtn.style.display = 'flex';
    }
}

class Word {
    constructor(text, x, y, type) {
        this.text = text.trim();
        this.x = x;
        this.y = y;
        this.type = type; 
        this.isDragging = false;
        this.offsetX = 0;
        this.offsetY = 0;
        this.width = 0;
        this.height = 20; 

        this.isFalling = false;
        this.fallSpeed = 0;
        this.gravity = 0.5;
        this.opacity = 255;
        this.fadeSpeed = 3;
        this.rotation = radians(random(-5, 5));

        this.isHovered = false;
        this.isClicked = false;
    }
    
display() {
    if (this.width === 0) {
        textSize(14);
        textFont('Times New Roman, monospace');
        this.width = textWidth(this.text) + 20;
    }

    if (this.isFalling) {
        this.fallSpeed += this.gravity;
        this.y += this.fallSpeed;
        this.opacity -= this.fadeSpeed;

        if (this.y > height + 50 || this.opacity <= 0) {
            this.opacity = 0;
            return; 
        }
    }

    // Smooth scale transition
    if (this._scaleVal === undefined) this._scaleVal = 1;
    let targetScale = 1;
    if (this.isClicked) {
        targetScale = 1.22;
    } else if (this.isHovered) {
        targetScale = 1.15;
    }
    // Smoothly interpolate scale
    this._scaleVal += (targetScale - this._scaleVal) * 0.18;
    let scaleVal = this._scaleVal;

    // More blurred shadow
    let shadowAlpha = this.isFalling ? this.opacity * 0.2 : 50;
    let shadowY = this.isClicked ? 7 : this.isHovered ? 5 : 3;
    let shadowBlur = this.isClicked ? 16 : this.isHovered ? 12 : 8;
    if (this.isClicked) shadowAlpha = 100;
    else if (this.isHovered) shadowAlpha = 80;

    push();
    let cx = this.x + this.width/2 - 5;
    let cy = this.y - 3 + this.height/2;
    translate(cx, cy);
    rotate(this.rotation);
    scale(scaleVal);

    fill(0, 0, 0, shadowAlpha);
    noStroke();
    rect(-this.width/2 + 3, -this.height/2 + shadowY, this.width, this.height + shadowBlur);

    fill(250, 248, 240, this.opacity); 
    stroke(0, 0, 0, this.opacity); 
    strokeWeight(2);
    rect(-this.width/2, -this.height/2, this.width, this.height + 8);

    fill(0, 0, 0, this.opacity); 
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(14); 
    textFont('Times New Roman, monospace'); 
    textStyle(NORMAL); 
    text(this.text, 0, 0); 

    pop();
}
    
    isMouseOver() {
        return mouseX > this.x - 5 && mouseX < this.x + this.width - 5 &&
               mouseY > this.y - 15 && mouseY < this.y + this.height - 7;
    }
    
    startDrag() {
        this.isDragging = true;
        this.offsetX = mouseX - this.x;
        this.offsetY = mouseY - this.y;
    }
    
    drag() {
        if (this.isDragging) {
            this.x = mouseX - this.offsetX;
            this.y = mouseY - this.offsetY;
            
            this.x = constrain(this.x, 5, width - this.width + 5);
            this.y = constrain(this.y, 20, height - 10);
        }
    }
    
    stopDrag() {
        const magnetSound = document.getElementById('magnetSound');
        magnetSound.play().catch(error => {
            console.log('Magnet sound play failed:', error);
        });

        magnetSound.loop = false;


        this.isDragging = false;
        
        
        if (this.type === 'sorry') {
            const magnetSound = document.getElementById('magnetFalling');
            magnetSound.play().catch(error => {
                console.log('Magnet sound play failed:', error);
            });

        magnetSound.loop = false;
            this.isFalling = true;
            this.fallSpeed = 0; 
        }
    }
    
    isVisible() {
        return this.opacity > 0 && this.y < height + 50;
    }
}

function loadCSV() {
    Papa.parse('sorrySheet.csv', {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            console.log('CSV loaded successfully:', results);
            csvData = results.data;
            csvLoaded = true;
            createWordsFromCSV();
        },
        error: function(error) {
            console.error('Error loading CSV:', error);
            csvLoaded = true; 
        }
    });
}

function createWordsFromCSV() {
    words = []; 
    
    csvData.forEach((row, index) => {
        const beforeText = row.Before || '';
        const sorryText = row.Sorry || '';
        const afterText = row.After || '';
        
        if (beforeText.trim() !== '') {
            let beforeWords = beforeText.split(' ');
            for (let word of beforeWords) {
                if (word.trim() !== '') {
                    let randomX = random(20, width / 3 - 50);
                    let randomY = random(50, height * 0.7 - 50);
                    words.push(new Word(word, randomX, randomY, 'before'));
                }
            }
        }
        
        if (sorryText.trim() !== '') {
            let randomX = random(width * 0.2, width * 0.8 - 100);
            let randomY = random(height * 0.7, height - 50);
            words.push(new Word(sorryText, randomX, randomY, 'sorry'));
        }
        
        if (afterText.trim() !== '') {
            let afterWords = afterText.split(' ');
            for (let word of afterWords) {
                if (word.trim() !== '') {
                    // Random position in right third of canvas
                    let randomX = random(width * 2/3, width - 150);
                    let randomY = random(50, height * 0.7 - 50);
                    words.push(new Word(word, randomX, randomY, 'after'));
                }
            }
        }
    });
    
    console.log(`Created ${words.length} draggable words from ${csvData.length} sentences`);
}

// function preload() {
// }



function setup() {
    overlayCanvas = createCanvas(windowWidth, windowHeight);
    overlayCanvas.parent('overlayCanvas');
    overlayCanvas.style('pointer-events', 'auto');
    overlayCanvas.style('z-index', '2500'); 
    textSize(14);
    textFont('Times New Roman, monospace');
    
    createOverlayWords();
    
    window.addEventListener('resize', handleResize);
}

function createOverlayWords() {
    const titleWords = ["I'm", "sorry", "for", "the", "fridge", "magnets"];
    overlayWords = [];
    
    let totalWidth = 0;
    for (let i = 0; i < titleWords.length; i++) {
        totalWidth += titleWords[i].length * 8.5; 
        if (i < titleWords.length - 1) totalWidth += 30;
    }
    
    let startX = (windowWidth - totalWidth) / 2; 
    let currentX = startX;
    let y = windowHeight / 2 - 100; 
    
    for (let i = 0; i < titleWords.length; i++) {
        overlayWords.push(new Word(titleWords[i], currentX, y, 'title'));
        currentX += titleWords[i].length * 8.5 + 30; 
    }
}

function handleResize() {
    if (!showingOverlay && mainCanvas) {
        resizeCanvas(windowWidth, windowHeight);
        
        for (let word of words) {
            if (word.width) {
                word.x = constrain(word.x, 5, width - word.width);
                word.y = constrain(word.y, 20, height - 10);
            }
        }
    }
}

function draw() {
    // Draw horizontal gradient background
    function drawDoubleHorizontalGradient(cDark, cLight) {
        for (let x = 0; x < width; x++) {
            let inter;
            if (x < width / 2) {
                inter = map(x, 0, width / 2, 0, 1);
                let c = lerpColor(cDark, cLight, inter);
                stroke(c);
                line(x, 0, x, height);
            } else {
                inter = map(x, width / 2, width, 0, 1);
                let c = lerpColor(cLight, cDark, inter);
                stroke(c);
                line(x, 0, x, height);
            }
        }
    }

    let colorDark = color('#454545');
    let colorLight = color('#d1d1d1');
    drawDoubleHorizontalGradient(colorDark, colorLight);

    if (showingOverlay) {
        // Update and display overlay words
        let overlayHovering = false;
        for (let word of overlayWords) {
            word.isHovered = word.isMouseOver();
            word.isClicked = word.isDragging;
            if (word.isHovered) overlayHovering = true;
            word.drag();
            word.display();
        }
        cursor(overlayHovering ? HAND : ARROW);
    } else {
        // Show loading message if CSV isn't loaded yet
        if (!csvLoaded) {
            fill(50);
            textAlign(CENTER, CENTER);
            textSize(24);
            return;
        }
        words = words.filter(word => word.isVisible());
        let mainHovering = false;
        for (let word of words) {
            word.isHovered = word.isMouseOver() && !word.isFalling;
            word.isClicked = word.isDragging;
            if (word.isHovered) mainHovering = true;
            word.drag();
            word.display();
        }
        cursor(mainHovering ? HAND : ARROW);
    }
}

function mouseReleased() {
    if (showingOverlay) {
        if (overlayDragging) {
            overlayDragging.stopDrag();
            overlayDragging = null;
        }
    } else {
        if (dragging) {
            dragging.stopDrag();
            dragging = null;
        }
    }
}

// Handle window resize (p5.js built-in)
function windowResized() {
    if (!showingOverlay) {
        handleResize();
    }
}