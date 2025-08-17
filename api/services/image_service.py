"""
Image Upload and Processing Service
Replaces Supabase Storage functionality
"""

import os
import hashlib
import mimetypes
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from PIL import Image, ImageOps
import magic

from models import ProductImage, db
from utils.file_validator import FileValidator


class ImageService:
    def __init__(self, config):
        self.upload_folder = Path(config.UPLOAD_FOLDER)
        self.max_file_size = config.MAX_CONTENT_LENGTH
        self.allowed_extensions = config.ALLOWED_EXTENSIONS
        self.base_url = config.get('BASE_URL', 'https://compuoptica.com')
        
        # Create upload directories
        self.products_dir = self.upload_folder / 'products'
        self.users_dir = self.upload_folder / 'users'
        self.temp_dir = self.upload_folder / 'temp'
        
        for directory in [self.products_dir, self.users_dir, self.temp_dir]:
            directory.mkdir(parents=True, exist_ok=True)
    
    def upload_product_image(self, file, product_id: str, 
                           image_type: str = 'product',
                           is_primary: bool = False) -> Dict:
        """Upload and process product image."""
        try:
            # Validate file
            validation = self._validate_file(file)
            if not validation['valid']:
                return {'success': False, 'error': validation['error']}
            
            # Generate unique filename
            filename = self._generate_filename(file.filename, product_id)
            
            # Create product directory
            product_dir = self.products_dir / product_id
            product_dir.mkdir(exist_ok=True)
            
            # Save original file
            original_path = product_dir / filename
            file.save(str(original_path))
            
            # Process image (resize, optimize, create variants)
            processed_images = self._process_image(original_path, product_dir)
            
            # Get image dimensions and file info
            with Image.open(original_path) as img:
                width, height = img.size
                format_name = img.format.lower()
            
            # Create database record
            image_data = {
                'product_id': product_id,
                'url': f"{self.base_url}/uploads/products/{product_id}/{filename}",
                'webp_url': processed_images.get('webp'),
                'avif_url': processed_images.get('avif'),
                'thumbnail_url': processed_images.get('thumbnail'),
                'alt_text': f"Imagen de producto {product_id}",
                'image_type': image_type,
                'width': width,
                'height': height,
                'file_size_bytes': original_path.stat().st_size,
                'format': format_name,
                'storage_path': str(original_path),
                'mime_type': mimetypes.guess_type(str(original_path))[0],
                'is_primary': is_primary
            }
            
            # Set display order
            existing_images = ProductImage.query.filter_by(product_id=product_id).count()
            image_data['display_order'] = existing_images
            
            # Create image record
            product_image = ProductImage(**image_data)
            product_image.save()
            
            # If this is set as primary, update other images
            if is_primary:
                product_image.set_as_primary()
            
            return {
                'success': True,
                'image': product_image.to_dict(),
                'urls': {
                    'original': image_data['url'],
                    'webp': processed_images.get('webp'),
                    'avif': processed_images.get('avif'),
                    'thumbnail': processed_images.get('thumbnail')
                }
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def upload_multiple_images(self, files: List, product_id: str) -> Dict:
        """Upload multiple product images."""
        results = []
        errors = []
        
        for i, file in enumerate(files):
            is_primary = i == 0  # First image is primary by default
            result = self.upload_product_image(file, product_id, is_primary=is_primary)
            
            if result['success']:
                results.append(result['image'])
            else:
                errors.append({
                    'filename': file.filename,
                    'error': result['error']
                })
        
        return {
            'success': len(results) > 0,
            'uploaded': len(results),
            'failed': len(errors),
            'images': results,
            'errors': errors
        }
    
    def delete_image(self, image_id: str) -> Dict:
        """Delete product image and files."""
        try:
            image = ProductImage.query.get(image_id)
            if not image:
                return {'success': False, 'error': 'Image not found'}
            
            # Delete physical files
            if image.storage_path and os.path.exists(image.storage_path):
                os.remove(image.storage_path)
            
            # Delete variants (webp, avif, thumbnail)
            base_path = Path(image.storage_path).parent
            filename_base = Path(image.storage_path).stem
            
            variant_files = [
                base_path / f"{filename_base}_thumbnail.jpg",
                base_path / f"{filename_base}.webp",
                base_path / f"{filename_base}.avif"
            ]
            
            for variant_file in variant_files:
                if variant_file.exists():
                    variant_file.unlink()
            
            # Delete database record
            image.delete()
            
            return {'success': True}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def optimize_image(self, image_path: Path, max_width: int = 1200, 
                      quality: int = 85) -> Path:
        """Optimize image size and quality."""
        try:
            with Image.open(image_path) as img:
                # Convert to RGB if necessary
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                # Resize if too large
                if img.width > max_width:
                    ratio = max_width / img.width
                    new_height = int(img.height * ratio)
                    img = img.resize((max_width, new_height), Image.Resampling.LANCZOS)
                
                # Auto-orient based on EXIF
                img = ImageOps.exif_transpose(img)
                
                # Save optimized version
                optimized_path = image_path.parent / f"{image_path.stem}_optimized{image_path.suffix}"
                img.save(optimized_path, optimize=True, quality=quality)
                
                return optimized_path
                
        except Exception as e:
            print(f"Error optimizing image {image_path}: {e}")
            return image_path
    
    def create_thumbnail(self, image_path: Path, size: Tuple[int, int] = (300, 300)) -> Optional[str]:
        """Create thumbnail version of image."""
        try:
            with Image.open(image_path) as img:
                # Convert to RGB if necessary
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                # Create thumbnail
                img.thumbnail(size, Image.Resampling.LANCZOS)
                
                # Save thumbnail
                thumbnail_path = image_path.parent / f"{image_path.stem}_thumbnail.jpg"
                img.save(thumbnail_path, format='JPEG', quality=80, optimize=True)
                
                # Return URL
                relative_path = thumbnail_path.relative_to(self.upload_folder)
                return f"{self.base_url}/uploads/{relative_path}"
                
        except Exception as e:
            print(f"Error creating thumbnail for {image_path}: {e}")
            return None
    
    def convert_to_webp(self, image_path: Path, quality: int = 80) -> Optional[str]:
        """Convert image to WebP format."""
        try:
            with Image.open(image_path) as img:
                # Convert to RGB if necessary
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                # Save as WebP
                webp_path = image_path.parent / f"{image_path.stem}.webp"
                img.save(webp_path, format='WebP', quality=quality, optimize=True)
                
                # Return URL
                relative_path = webp_path.relative_to(self.upload_folder)
                return f"{self.base_url}/uploads/{relative_path}"
                
        except Exception as e:
            print(f"Error converting to WebP {image_path}: {e}")
            return None
    
    def convert_to_avif(self, image_path: Path, quality: int = 50) -> Optional[str]:
        """Convert image to AVIF format (if supported)."""
        try:
            with Image.open(image_path) as img:
                # Convert to RGB if necessary
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                # Save as AVIF (requires pillow-avif-plugin)
                avif_path = image_path.parent / f"{image_path.stem}.avif"
                img.save(avif_path, format='AVIF', quality=quality)
                
                # Return URL
                relative_path = avif_path.relative_to(self.upload_folder)
                return f"{self.base_url}/uploads/{relative_path}"
                
        except Exception as e:
            print(f"Error converting to AVIF {image_path}: {e}")
            return None
    
    def _process_image(self, image_path: Path, output_dir: Path) -> Dict[str, str]:
        """Process image to create optimized variants."""
        results = {}
        
        # Optimize original
        optimized_path = self.optimize_image(image_path)
        if optimized_path != image_path:
            # Replace original with optimized version
            image_path.unlink()
            optimized_path.rename(image_path)
        
        # Create thumbnail
        thumbnail_url = self.create_thumbnail(image_path)
        if thumbnail_url:
            results['thumbnail'] = thumbnail_url
        
        # Create WebP version
        webp_url = self.convert_to_webp(image_path)
        if webp_url:
            results['webp'] = webp_url
        
        # Create AVIF version (if supported)
        avif_url = self.convert_to_avif(image_path)
        if avif_url:
            results['avif'] = avif_url
        
        return results
    
    def _validate_file(self, file) -> Dict:
        """Validate uploaded file."""
        if not file or not file.filename:
            return {'valid': False, 'error': 'No file provided'}
        
        # Check file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > self.max_file_size:
            return {'valid': False, 'error': 'File too large'}
        
        # Check file extension
        extension = Path(file.filename).suffix.lower().lstrip('.')
        if extension not in self.allowed_extensions:
            return {'valid': False, 'error': f'File type not allowed. Allowed: {", ".join(self.allowed_extensions)}'}
        
        # Check MIME type using python-magic
        file_content = file.read()
        file.seek(0)
        
        mime_type = magic.from_buffer(file_content, mime=True)
        if not mime_type.startswith('image/'):
            return {'valid': False, 'error': 'File is not a valid image'}
        
        return {'valid': True}
    
    def _generate_filename(self, original_filename: str, product_id: str) -> str:
        """Generate unique filename for uploaded image."""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        extension = Path(original_filename).suffix.lower()
        
        # Create hash of original filename for uniqueness
        filename_hash = hashlib.md5(original_filename.encode()).hexdigest()[:8]
        
        return f"{product_id}_{timestamp}_{filename_hash}{extension}"
    
    def get_image_stats(self) -> Dict:
        """Get image storage statistics."""
        try:
            total_images = ProductImage.query.count()
            total_size = 0
            
            # Calculate total storage size
            for image in ProductImage.query.all():
                if image.storage_path and os.path.exists(image.storage_path):
                    total_size += os.path.getsize(image.storage_path)
            
            return {
                'total_images': total_images,
                'total_size_bytes': total_size,
                'total_size_mb': round(total_size / (1024 * 1024), 2),
                'upload_folder': str(self.upload_folder)
            }
            
        except Exception as e:
            return {'error': str(e)}
    
    def cleanup_orphaned_files(self) -> Dict:
        """Clean up physical files that don't have database records."""
        try:
            cleaned_files = []
            
            # Get all image paths from database
            db_paths = set()
            for image in ProductImage.query.all():
                if image.storage_path:
                    db_paths.add(image.storage_path)
            
            # Scan upload directory
            for file_path in self.upload_folder.rglob('*'):
                if file_path.is_file() and str(file_path) not in db_paths:
                    # Check if it's an image file
                    if file_path.suffix.lower() in ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif']:
                        file_path.unlink()
                        cleaned_files.append(str(file_path))
            
            return {
                'success': True,
                'cleaned_files': len(cleaned_files),
                'files': cleaned_files
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}