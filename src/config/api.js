// Environment configuration
const config = {
  development: {
    API_BASE_URL: "http://localhost:3000",
  },
  production: {
    API_BASE_URL: "https://tilawa-server.vercel.app", // Replace with your actual backend URL
  },
};

const environment = import.meta.env.PROD ? "production" : "development";

export const API_BASE_URL = config[environment].API_BASE_URL;
