const attached = new WeakMap();

export function attach(board, app) {
    const pointer = event => {
        if (!event.isPrimary || event.button !== 0) return;
        const rect = board.getBoundingClientRect();
        app.invokeMethodAsync("ReceivePointer", event.clientX - rect.left, event.clientY - rect.top,
            rect.width, rect.height, event.pointerType);
    };
    const key = event => { if (event.key === " ") event.preventDefault(); };
    const blur = () => app.invokeMethodAsync("Interrupt", "Window lost focus");
    const visibility = () => { if (document.hidden) blur(); };
    let size = board.getBoundingClientRect();
    const observer = new ResizeObserver(() => {
        const next = board.getBoundingClientRect();
        if (size.width !== next.width || size.height !== next.height)
            app.invokeMethodAsync("Interrupt", "Play area resized");
        size = next;
    });
    observer.observe(board);
    board.addEventListener("pointerdown", pointer);
    board.addEventListener("keydown", key);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    attached.set(board, { pointer, key, blur, visibility, observer });
}

export function detach(board) {
    const listeners = attached.get(board);
    if (!listeners) return;
    board.removeEventListener("pointerdown", listeners.pointer);
    board.removeEventListener("keydown", listeners.key);
    window.removeEventListener("blur", listeners.blur);
    document.removeEventListener("visibilitychange", listeners.visibility);
    listeners.observer.disconnect();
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
