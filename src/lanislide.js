function LaniSlide (selector, options = {}) {
    this.container = document.querySelector(selector);
    if (!this.container) return console.error(`LaniSlide: No container with selector ${selector} found`);
    
    this.opt = Object.assign({
        items: 1,
        loop: false,
        speed: 100,
        nav: true,
        controls: true,
        controlsText: ["<", ">"],
        prevButton: null,
        nextButton: null,
        slideBy: 1,
        autoplay: false,
        autoplayTimeout: 3000,
        autoplayHoverPause: true,
    }, options);

    this.originalSlides = Array.from(this.container.children);
    this.slides = this.originalSlides.slice(0);
    this.slides.className = 'slide';
    this.currentIndex = this.opt.loop ? this._getCloneCount() : 0;
    
    this._init();
    this._updatePosition();
}

LaniSlide.prototype._init = function () {
    this.container.classList.add('lanislide-wrapper');

    this._createContent()
    this._createTrack();

    const showNav = this._getSlideCount() > this.opt.items;
    if (this.opt.controls && showNav) {
        this._createControls();
    }

    if (this.opt.nav) {
        this._createNav();
    }

    if (this.opt.autoplay) {
        this._startAutoplay();

        if (this.opt.autoplayHoverPause) {
            this.container.onmouseenter = () => this._stopAutoplay();
            this.container.onmouseleave = () => this._startAutoplay();
        }
    }
}

LaniSlide.prototype._startAutoplay = function () {
    if (this._autoplayTimer) return;
    const slideBy = this._getSlideBy();

    this._autoplayTimer = setInterval(() => {
        this.moveSlide(slideBy);
    }, this.opt.autoplayTimeout)
}

LaniSlide.prototype._stopAutoplay = function () {
    clearInterval(this._autoplayTimer);
    this._autoplayTimer = null;
}

LaniSlide.prototype._createContent = function () {
    this.content = document.createElement('div');
    this.content.className = 'lanislide-content'
    this.container.appendChild(this.content);
}

LaniSlide.prototype._getCloneCount = function () {
    const slideCount = this._getSlideCount();
    
    if (slideCount <= this.opt.items) return 0;

    const slideBy = this._getSlideBy();
    const cloneCount = slideBy + this.opt.items;
    
    return cloneCount > slideCount ? slideCount : cloneCount;
}

LaniSlide.prototype._createTrack = function () {
    this.track = document.createElement('div');
    this.track.className = 'lanislide-track';
    
    const cloneCount = this._getCloneCount();

    if (this.opt.loop && cloneCount > 0) {
        const cloneHead = this.slides
            .slice(-cloneCount)
            .map(node => node.cloneNode(true));
        const cloneTail = this.slides
            .slice(0, cloneCount)
            .map(node => node.cloneNode(true));
        
        this.slides = cloneHead.concat(this.slides.concat(cloneTail));
    }
    
    this.slides.forEach(slide => {
        slide.classList.add('lanislide-slide');
        slide.style.flex = `0 0 calc(100% / ${this.opt.items})`;
        this.track.appendChild(slide);
    });

    this.content.appendChild(this.track);
}

LaniSlide.prototype._getSlideBy = function () {
    return this.opt.slideBy === "page" ? this.opt.items : this.opt.slideBy;
}

LaniSlide.prototype._createControls = function () {
    this.prevBtn = this.opt.prevButton 
        ? document.querySelector(`${this.opt.prevButton}`) 
        : document.createElement('button');
    this.nextBtn = this.opt.nextButton 
        ? document.querySelector(`${this.opt.nextButton}`) 
        : document.createElement('button');

    if (!this.opt.prevButton) {
        this.prevBtn.textContent = this.opt.controlsText[0];
        this.prevBtn.className = 'lanislide-prev';
        this.content.appendChild(this.prevBtn);
    }

    if (!this.opt.nextButton) {
        this.nextBtn.textContent = this.opt.controlsText[1];
        this.nextBtn.className = 'lanislide-next';
        this.content.appendChild(this.nextBtn);
    }

    const slideBy = this._getSlideBy();

    this.prevBtn.onclick = () => this.moveSlide(-slideBy);
    this.nextBtn.onclick = () => this.moveSlide(slideBy);
}

LaniSlide.prototype._getSlideCount = function () {
    return this.originalSlides.length;
}

LaniSlide.prototype._createNav = function () {
    this.navWrapper = document.createElement('div')
    this.navWrapper.className = 'lanislide-nav';

    const slideCount = this._getSlideCount();
    const pageCount = Math.ceil(slideCount / this.opt.items);

    for (let i = 0; i < pageCount; i++) {
        const dot = document.createElement('button');
        dot.className = 'lanislide-dot';

        if (i === 0) {
            dot.classList.add('active');
        }

        dot.onclick = () => {
            this.currentIndex = this.opt.loop 
                ? i * this.opt.items + this._getCloneCount()
                : i * this.opt.items;
            this._updatePosition();
        }

        this.navWrapper.appendChild(dot);
    }

    this.container.appendChild(this.navWrapper);

}

LaniSlide.prototype.moveSlide = function (step) {
    if (this._isAnimating) return;
    this._isAnimating = true;

    const maxIndex = this.slides.length - this.opt.items;

    this.currentIndex = Math.min(
        Math.max(this.currentIndex + step, 0), 
        maxIndex
    );

    const slideCount = this._getSlideCount();

    setTimeout(() => {
        if (this.opt.loop) {
            if (this.currentIndex < this._getCloneCount()) {
                this.currentIndex += slideCount;
                this._updatePosition(true);
            } else if (this.currentIndex > slideCount + 1) {
                this.currentIndex -= slideCount;
                this._updatePosition(true);
            }  
        }
        this._isAnimating = false;
    }, this.opt.speed);
    
    this._updatePosition();
}

// 4 5 6 (clone) [1 2 3 4 5 6] 1 2  3 (clone)
// 0 1 2          3 4 5 6 7 8  9 10 11

LaniSlide.prototype._updateNav = function () {
    if (!this.navWrapper) return;
    let realIndex = this.currentIndex;

    if (this.opt.loop) {
        const slideCount = this._getSlideCount();
        realIndex = 
            (this.currentIndex - this._getCloneCount() + slideCount) % 
            slideCount;
    }

    const pageIndex = Math.floor(realIndex / this.opt.items);
    
    const dots = Array.from(this.navWrapper.children);
    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === pageIndex);
    })
    
}

LaniSlide.prototype._updatePosition = function (instant = false) {
    this.track.style.transition = instant 
    ? 'none' 
    : `transform ease-in-out ${this.opt.speed}ms`
    this.offset = -(this.currentIndex * (100 / this.opt.items));
    this.track.style.transform = `translateX(${this.offset}%)`;

    this._updateNav();
}