FROM node:26-slim
WORKDIR /app
COPY package.json server.mjs worker.mjs grade.mjs schematic.js logic.js devices.js opamps.js models.js LICENSE ./
COPY ngspice ./ngspice
ENV HOST=0.0.0.0 PORT=8095
USER node
EXPOSE 8095
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:8095/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.mjs"]
