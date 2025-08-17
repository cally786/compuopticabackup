#!/bin/bash
# CompuÓptica E-commerce - Deployment Script

echo "🚀 Deploying CompuÓptica E-commerce..."

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip install -r api/requirements.txt

# Setup database
echo "🗄️  Setting up database..."
mysql -u $MYSQL_USER -p$MYSQL_PASSWORD < database/schema.sql

# Create uploads directories
echo "📁 Creating upload directories..."
mkdir -p uploads/products uploads/users
chmod 755 uploads/products uploads/users

# Setup cron jobs
echo "⏰ Setting up cron jobs..."
(crontab -l 2>/dev/null; echo "*/30 * * * * /usr/bin/python3 /var/www/compuoptica/cron/sync_siigo.py") | crontab -

# Start services
echo "🔄 Starting services..."
systemctl restart nginx
systemctl restart mysql

# Start Python API
echo "🐍 Starting Python API..."
cd api
gunicorn --bind 127.0.0.1:5000 --workers 4 --daemon app:create_app

echo "✅ Deployment complete!"
echo "🌐 Site available at: http://compuoptica.com"