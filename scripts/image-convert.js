const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

async function main() {
    const [
        ,
        ,
        downloadsFolder,
        filename,
        desk,
        topicCode,
        articleId = null
    ] = process.argv;

    if (
        !downloadsFolder ||
        !filename ||
        !desk ||
        !topicCode ||
        (desk.toLowerCase() !== "banners" && !articleId)
    ) {
        console.error(
            "Usage:\n" +
            "  Article: npm run convert -- <filename> <desk> <topic> <articleId>\n" +
            "  Banner:  npm run convert -- <filename> banners <bannerName>"
        );
        process.exit(1);
    }

    const inputPath = path.join(
        __dirname,
        "..",
        downloadsFolder,
        filename
    );

    if (!fs.existsSync(inputPath)) {
        console.error(`Input file not found: ${inputPath}`);
        process.exit(1);
    }

    let outputDirectory;
    let outputPath;

    if (desk.toLowerCase() === "banners") {
        outputDirectory = path.join(
            __dirname,
            "..",
            "app",
            "public",
            "images",
            "banners"
        );

        outputPath = path.join(
            outputDirectory,
            `${topicCode}.webp`
        );
    } else {
        outputDirectory = path.join(
            __dirname,
            "..",
            "app",
            "public",
            "images",
            desk.toLowerCase(),
            topicCode.toLowerCase()
        );

        outputPath = path.join(
            outputDirectory,
            `${articleId}.webp`
        );
    }

    fs.mkdirSync(outputDirectory, { recursive: true });

    try {
        await sharp(inputPath)
            .rotate()
            .resize({
                width: 1400,
                withoutEnlargement: true
            })
            .webp({
                quality: 85,
                effort: 6
            })
            .toFile(outputPath);

        console.log(`Saved: ${outputPath}`);
    } catch (error) {
        console.error("Image conversion failed:");
        console.error(error);
        process.exit(1);
    }
}

main();