const attached = new WeakMap();

export function attach(board, app) {
    const pointer = event => {
        if (event.pointerType !== "touch" || !event.isPrimary || event.button !== 0) return;
        const rect = board.getBoundingClientRect();
        app.invokeMethodAsync("ReceiveTouch", event.clientX - rect.left, event.clientY - rect.top,
            rect.width, rect.height);
    };
    const blur = () => app.invokeMethodAsync("Interrupt", "Window lost focus");
    const visibility = () => { if (document.hidden) blur(); };
    const fishing = board.classList.contains("fishing-board");
    const play = board.parentElement;
    const viewport = window.visualViewport;
    const fitViewport = () => {
        if (!viewport) return;
        play.style.setProperty("--viewport-width", `${viewport.width}px`);
        play.style.setProperty("--viewport-height", `${viewport.height}px`);
        play.style.setProperty("--viewport-left", `${viewport.offsetLeft}px`);
        play.style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
    };
    if (fishing) {
        fitViewport();
        viewport?.addEventListener("resize", fitViewport);
        viewport?.addEventListener("scroll", fitViewport);
    }
    let size = board.getBoundingClientRect();
    let immersive = false;
    const markPlayfield = () => {
        size = board.getBoundingClientRect();
        immersive = play.classList.contains("fishing-active");
    };
    const observer = new ResizeObserver(() => {
        const next = board.getBoundingClientRect();
        const nextImmersive = play.classList.contains("fishing-active");
        const resized = fishing
            ? immersive && nextImmersive && Math.abs(size.width - next.width) > 1
            : size.width !== next.width || size.height !== next.height;
        size = next;
        immersive = nextImmersive;
        if (resized) app.invokeMethodAsync("Interrupt", "Play area resized");
    });
    observer.observe(board);
    board.addEventListener("pointerdown", pointer);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    attached.set(board, { pointer, blur, visibility, observer, viewport: fishing ? viewport : null, fitViewport, markPlayfield });
    return navigator.maxTouchPoints > 0;
}

export function revealBoard(board) {
    attached.get(board)?.markPlayfield();
    board.focus({ preventScroll: true });
}

export function detach(board) {
    const listeners = attached.get(board);
    if (!listeners) return;
    board.removeEventListener("pointerdown", listeners.pointer);
    window.removeEventListener("blur", listeners.blur);
    document.removeEventListener("visibilitychange", listeners.visibility);
    listeners.observer.disconnect();
    listeners.viewport?.removeEventListener("resize", listeners.fitViewport);
    listeners.viewport?.removeEventListener("scroll", listeners.fitViewport);
    attached.delete(board);
}

export function drawShapeStimulus(canvas, rgba) {
    const pixels = new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength);
    canvas.getContext("2d").putImageData(new ImageData(pixels, canvas.width, canvas.height), 0, 0);
}

export function downloadResearchRecord(filename, json) {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
