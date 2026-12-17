const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.82;

function canvasToImagePayload(sourceWidth, sourceHeight, drawFn) {
    let width = sourceWidth;
    let height = sourceHeight;

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
        } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
        }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = dataUrl.split(',')[1];
    return {
        dataUrl,
        data: base64,
        mimeType: 'image/jpeg'
    };
}

export function compressImageFile(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
            reject(new Error('Please select a valid image file.'));
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                try {
                    const payload = canvasToImagePayload(img.width, img.height, (ctx, w, h) => {
                        ctx.drawImage(img, 0, 0, w, h);
                    });
                    resolve(payload);
                } catch (err) {
                    reject(err);
                }
            };
            img.onerror = () => reject(new Error('Could not read the selected image.'));
            img.src = reader.result;
        };
        reader.onerror = () => reject(new Error('Failed to load the selected file.'));
        reader.readAsDataURL(file);
    });
}

export function captureVideoFrame(videoEl) {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
        throw new Error('Camera is not ready yet.');
    }
    return canvasToImagePayload(videoEl.videoWidth, videoEl.videoHeight, (ctx, w, h) => {
        ctx.drawImage(videoEl, 0, 0, w, h);
    });
}

export async function openCameraStream() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live camera is not supported in this browser. Please upload a photo instead.');
    }

    try {
        return await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false
        });
    } catch {
        return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
}

export function stopCameraStream(stream) {
    if (!stream) return;
    stream.getTracks().forEach(track => track.stop());
}

