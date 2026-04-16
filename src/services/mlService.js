import * as tf from '@tensorflow/tfjs';
let model = null;
async function loadModel() {
    if (model)
        return model;
    try {
        model = await tf.loadLayersModel('indexeddb://pavement-mtd-model');
        console.log('Model loaded from IndexedDB');
        return model;
    }
    catch (error) {
        console.log('Creating new model from scratch');
        return createDefaultModel();
    }
}
function createDefaultModel() {
    const inputs = tf.input({ shape: [224, 224, 3] });
    let x = tf.layers.conv2d({
        filters: 32,
        kernelSize: 3,
        activation: 'relu',
        padding: 'same'
    }).apply(inputs);
    x = tf.layers.maxPooling2d({ poolSize: 2 }).apply(x);
    x = tf.layers.conv2d({
        filters: 64,
        kernelSize: 3,
        activation: 'relu',
        padding: 'same'
    }).apply(x);
    x = tf.layers.maxPooling2d({ poolSize: 2 }).apply(x);
    x = tf.layers.conv2d({
        filters: 128,
        kernelSize: 3,
        activation: 'relu',
        padding: 'same'
    }).apply(x);
    x = tf.layers.maxPooling2d({ poolSize: 2 }).apply(x);
    x = tf.layers.flatten().apply(x);
    x = tf.layers.dense({ units: 256, activation: 'relu' }).apply(x);
    x = tf.layers.dropout({ rate: 0.5 }).apply(x);
    const mtdOutput = tf.layers.dense({
        units: 1,
        activation: 'linear',
        name: 'mtd_output'
    }).apply(x);
    const confidenceOutput = tf.layers.dense({
        units: 1,
        activation: 'sigmoid',
        name: 'confidence_output'
    }).apply(x);
    const outputs = [mtdOutput, confidenceOutput];
    const model = tf.model({ inputs, outputs });
    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: ['meanSquaredError', 'binaryCrossentropy'],
        metrics: ['mae']
    });
    return model;
}
async function preprocessImage(canvas) {
    return tf.tidy(() => {
        let img = tf.browser.fromPixels(canvas, 3);
        img = tf.image.resizeBilinear(img, [224, 224]);
        img = img.cast('float32');
        img = tf.sub(img, 127.5);
        img = tf.mul(img, 1 / 127.5);
        return tf.expandDims(img, 0);
    });
}
export async function predictMTDFromPhoto(canvas) {
    const model = await loadModel();
    const input = await preprocessImage(canvas);
    try {
        const [mtdTensor, confidenceTensor] = model.predict(input);
        const mtdValue = (await mtdTensor.data())[0];
        const confidenceValue = (await confidenceTensor.data())[0];
        mtdTensor.dispose();
        confidenceTensor.dispose();
        const normalizedMTD = Math.max(0, Math.min(2.0, mtdValue * 2.0 + 0.5));
        return {
            mtd: normalizedMTD,
            confidence: confidenceValue,
            distribution: [normalizedMTD, confidenceValue]
        };
    }
    finally {
        input.dispose();
    }
}
export async function trainModel(images, labels, epochs = 50) {
    const model = await loadModel();
    const imagesBatch = await Promise.all(images.map(img => preprocessImage(img)));
    const imagesTensor = tf.concat(imagesBatch, 0);
    const labelsTensor = tf.tensor2d(labels, [labels.length, 1]);
    await model.fit(imagesTensor, [labelsTensor, labelsTensor], {
        epochs,
        batchSize: 4,
        shuffle: true,
        verbose: 1
    });
    await model.save('indexeddb://pavement-mtd-model');
    imagesTensor.dispose();
    labelsTensor.dispose();
}
