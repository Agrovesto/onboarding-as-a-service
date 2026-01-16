# Stage 1: Build the app
FROM node:22 AS build

# Set environment variables for Vite
ENV VITE_BASE_URL=https://platform-service.agrovesto.com
ENV VITE_ENV=Live
ENV VITE_GOOGLE_MAPS_API_KEY=AIzaSyCNI264P2MdIXNAUP06GUULi_We1MUtaFo

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install dependencies, using --legacy-peer-deps to bypass peer dependency conflicts
RUN npm install --legacy-peer-deps

# Copy the rest of the application code
COPY . .

# Build the React app using Vite for production with --no-throw-on-error
RUN npm run build

# Stage 2: Serve the app using Nginx
FROM nginx:alpine AS production

# Set the working directory in the Nginx container
WORKDIR /usr/share/nginx/html

# Copy the build from the build stage to the Nginx container
COPY --from=build /app/dist .

# Expose port 3000 to the outside
EXPOSE 3000

# Start Nginx to serve the app
CMD ["nginx", "-g", "daemon off;"]
