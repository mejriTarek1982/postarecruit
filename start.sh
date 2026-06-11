#!/bin/bash
# ════════════════════════════════════════════════════════════════
#  start.sh — Démarrage Portail Recrutement البريد التونسي
# ════════════════════════════════════════════════════════════════
BLUE='\033[1;34m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "\n${BLUE}══════════════════════════════════════════════════"
echo -e "  Portail Recrutement — الديوان الوطني للبريد"
echo -e "══════════════════════════════════════════════════${NC}\n"

# Kill any running servers
echo -e "${YELLOW}⏹  Arrêt des serveurs précédents...${NC}"
pkill -f "node server.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
sleep 1

# Check backend dependencies
if [ ! -d "backend/node_modules" ]; then
  echo -e "${YELLOW}📦 Installation des dépendances backend...${NC}"
  cd backend && npm install --silent && cd ..
fi

# Check frontend dependencies
if [ ! -d "front/node_modules" ]; then
  echo -e "${YELLOW}📦 Installation des dépendances frontend...${NC}"
  cd front && npm install --silent && cd ..
fi

# Start backend
echo -e "${GREEN}🔧 Démarrage du backend (port 5000)...${NC}"
cd backend
node server.js > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
cd ..
sleep 3

# Check backend started
if ! kill -0 $BACKEND_PID 2>/dev/null; then
  echo -e "${RED}❌ Erreur backend — voir /tmp/backend.log:${NC}"
  tail -20 /tmp/backend.log
  exit 1
fi
echo -e "${GREEN}✅ Backend démarré (PID: $BACKEND_PID)${NC}"

# Start frontend
echo -e "${GREEN}🎨 Démarrage du frontend (port 5173)...${NC}"
cd front
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
sleep 3

echo -e "\n${BLUE}══════════════════════════════════════════════════"
echo -e "  ✅ Application démarrée !"
echo -e "══════════════════════════════════════════════════${NC}"
echo -e "  🌐 Frontend : ${GREEN}http://localhost:5173${NC}"
echo -e "  🔌 Backend  : ${GREEN}http://localhost:5000${NC}"
echo -e "  💚 Santé    : ${GREEN}http://localhost:5000/api/health${NC}"
echo ""
echo -e "  ${YELLOW}Comptes de test:${NC}"
echo -e "  Admin     : admin@poste.tn         / Admin123!"
echo -e "  Recruteur : rh.tunis@poste.tn      / Recruiter123!"
echo -e "  Candidat  : candidate@email.com    / Candidate123!"
echo ""
echo -e "  Pour arrêter: ${RED}kill $BACKEND_PID $FRONTEND_PID${NC}"
echo -e "${BLUE}══════════════════════════════════════════════════${NC}\n"

# Keep running and show logs
wait $FRONTEND_PID
