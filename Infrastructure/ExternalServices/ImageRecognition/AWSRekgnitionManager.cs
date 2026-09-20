using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Repositories;
using NomaOS.Onboarding.Core.Interfaces.Services;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using Amazon;
using Amazon.Rekognition;
using Amazon.Rekognition.Model;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Amazon.S3.Transfer;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using S3Object = Amazon.Rekognition.Model.S3Object;

namespace NomaOS.Onboarding.Infrastructure.ExternalServices.ImageRecognition
{
    public class AWSRekgnitionManager  : IAWSRekognitionManager
    {
        private readonly AmazonRekognitionClient _rekognitionClient;
        private readonly AmazonS3Client _s3Client;
        private readonly IConfiguration _configuration;
        private const float SimilarityThreshold = 70F;
        private readonly ILogger<AWSRekgnitionManager> _log;
        private readonly string _bucketName;


        public AWSRekgnitionManager(
    IConfiguration configuration,
    ILogger<AWSRekgnitionManager> log)
        {
            _log = log;

            Console.WriteLine("========== AWS CONFIG DEBUG ==========");

            foreach (var item in configuration.AsEnumerable())
            {
                if (item.Key.StartsWith("AWS"))
                {
                    Console.WriteLine($"{item.Key} = {item.Value}");
                }
            }

            _bucketName = configuration["AWS:BucketName"];

            var awsAccessKey = configuration["AWS:AccessKey"];
            var awsSecretKey = configuration["AWS:SecretKey"];
            var region = configuration["AWS:Region"];

            Console.WriteLine($"Region = {region}");

            if (string.IsNullOrEmpty(region))
            {
                throw new AmazonClientException("AWS Region is not configured properly.");
            }

            var credentials = new BasicAWSCredentials(awsAccessKey, awsSecretKey);

            _rekognitionClient = new AmazonRekognitionClient(
                credentials,
                RegionEndpoint.GetBySystemName(region));

            _s3Client = new AmazonS3Client(
                credentials,
                RegionEndpoint.GetBySystemName(region));

            _configuration = configuration;
        }
      
        public async Task<(byte[] FileBytes, string ContentType, string FileName)> GetFileAsync(string fileKey)
        {
            if (string.IsNullOrEmpty(fileKey))
                throw new ArgumentException("File key cannot be null or empty.", nameof(fileKey));

            try
            {
                string bucketName = _configuration["AWS:BucketName"];
                if (string.IsNullOrEmpty(bucketName))
                    throw new Exception("AWS S3 bucket is not configured.");

                var response = await _s3Client.GetObjectAsync(bucketName, fileKey);

                byte[] fileBytes;
                using (var memoryStream = new MemoryStream())
                {
                    await response.ResponseStream.CopyToAsync(memoryStream);
                    fileBytes = memoryStream.ToArray();
                }

                return (FileBytes: fileBytes,
                        ContentType: response.Headers.ContentType,
                        FileName: Path.GetFileName(fileKey));
            }
            catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
            {
                throw new Exception($"File with key '{fileKey}' not found in S3 bucket.");
            }
            catch (Exception ex)
            {
                throw new Exception($"Error fetching file from S3: {ex.Message}");
            }
        }

        public async Task<string> UploadFileAsync(IFormFile file, string folderName)
        {
            if (file == null || file.Length == 0)
            {
                return "Invalid file.";
            }

            try
            {
                string bucketName = _configuration["AWS:BucketName"];
                if (string.IsNullOrEmpty(bucketName))
                {
                    return "AWS S3 bucket is not configured.";
                }

                byte[] fileBytes;
                using (var memoryStream = new MemoryStream())
                {
                    await file.CopyToAsync(memoryStream);
                    fileBytes = memoryStream.ToArray();
                }

                using var md5 = System.Security.Cryptography.MD5.Create();
                var fileHash = BitConverter.ToString(md5.ComputeHash(fileBytes)).Replace("-", "").ToLower();

                string keyPrefix = string.IsNullOrEmpty(folderName) ? "" : $"{folderName}/";

                var listRequest = new ListObjectsV2Request
                {
                    BucketName = bucketName,
                    Prefix = keyPrefix
                };

                var existingObjects = await _s3Client.ListObjectsV2Async(listRequest);

                foreach (var obj in existingObjects.S3Objects)
                {
                    var metadata = await _s3Client.GetObjectMetadataAsync(bucketName, obj.Key);

                    string existingHash = null;
                    if (metadata.Metadata.Keys.Contains("x-amz-meta-filehash"))
                    {
                        existingHash = metadata.Metadata["x-amz-meta-filehash"];
                    }

                    if (existingHash != null && existingHash == fileHash)
                    {
                        return obj.Key;
                    }

                }
               // string fileKey = $"{keyPrefix}{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
                string fileKey = $"{folderName}{Path.GetExtension(file.FileName)}";

                using (var memoryStream = new MemoryStream(fileBytes))
                {
                    var putRequest = new PutObjectRequest
                    {
                        BucketName = bucketName,
                        Key = fileKey,
                        InputStream = memoryStream,
                        ContentType = file.ContentType
                    };

                    putRequest.Metadata.Add("FileHash", fileHash);

                    await _s3Client.PutObjectAsync(putRequest);
                }

                return fileKey;
            }
            catch (Exception ex)
            {
                throw new Exception($"Upload file error: {ex.Message}");
            }
        }

        public Task<ImageComparisonResponse> CompareFaces(IFormFile uploadedImage, ImageVerificationArgs args)
        {
            throw new NotImplementedException();
        }

        public Task DeleteFileAsync(string key)
        {
            throw new NotImplementedException();
        }

        public Task<byte[]> DownloadFileAsync(string key)
        {
            throw new NotImplementedException();
        }

        public Task<string> GetImageUrlAsync(string imageKey)
        {
            throw new NotImplementedException();
        }

        public string GetPresignedUrl(string key, TimeSpan? expiry = null)
        {
            throw new NotImplementedException();
        }

        public Task<string> UploadFileAsync(string key, Stream fileStream, string contentType)
        {
            throw new NotImplementedException();
        }

        public Task<ImageUploadResponse> UploadImage(IFormFile image, string userId, string businessCode, string? organizationCode)
        {
            throw new NotImplementedException();
        }
    }
}
