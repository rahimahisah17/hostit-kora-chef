# Small official Node.js image
FROM node:20-alpine
WORKDIR /app
# Copy the app into the image
COPY package.json server.js ./
# Run as the unprivileged node user, not root
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
