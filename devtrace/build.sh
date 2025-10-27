#!/bin/bash

# DevTrace Build Script
# This script builds the entire DevTrace module

set -e  # Exit on error

echo "🚀 Building DevTrace..."
echo ""

# Step 1: Build with Gradle
echo "📦 Step 1: Building native JAR and preparing dependencies..."
../gradlew clean build
echo "✅ Native build complete!"
echo ""

# Step 2: Build Ballerina package
echo "📦 Step 2: Building Ballerina package..."
cd ballerina
bal pack
echo "✅ Ballerina package built!"
echo ""

# Step 3: Publish to local repository
echo "📦 Step 3: Publishing to local repository..."
bal push --repository=local
echo "✅ Published to local repository!"
echo ""

echo "🎉 DevTrace build complete!"
echo ""
echo "Next steps:"
echo "  1. Start the server:       cd examples/server && npm install && npm start"
echo "  2. Start the visualizer:   cd examples/trace-viewer && npm install && npm run dev"
echo "  3. Open http://localhost:5173/ in your browser"
echo "  4. Run the sample service: cd examples/sample-service && bal run"
echo ""
