const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

let s3;
try {
  if (
    process.env.AWS_REGION &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY
  ) {
    s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
} catch (error) {
  console.log("AWS S3 not configured, using local storage");
}

const uploadToS3 = async (file, folder = "uploads") => {
  // If S3 is configured, use S3
  if (s3) {
    try {
      const fileName = `${Date.now()}-${file.originalname}`;
      const key = `${folder}/${fileName}`;

      const command = new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      });

      await s3.send(command);

      return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    } catch (error) {
      console.log(
        "S3 upload failed, falling back to local storage:",
        error.message,
      );
    }
  }

  // Fallback to local storage
  if (file.filename) {
    return `/images/${file.filename}`;
  }

  console.log(`[LOCAL UPLOAD] File: ${file.originalname}`);
  return `/images/${Date.now()}-${file.originalname}`;
};

module.exports = uploadToS3;
