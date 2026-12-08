import api from "@/lib/api";

export const authService = {
    login: async (email: string, password: string) => {
        const res = await api.post("/auth/login", { email, password });
        return res.data?.data || res.data;
    },

    logout: async () => {
        const refreshToken = localStorage.getItem("jsa_refresh_token");
        if (refreshToken) {
            await api.post("/auth/logout", { token: refreshToken }).catch(() => { });
        }
    },

    forgotPassword: async (email: string) => {
        const res = await api.post("/auth/forgot-password", { email });
        return res.data?.data || res.data;
    },

    resetPassword: async (token: string, password: string) => {
        // Matches backend: resetPassword({ token, password, req })
        const res = await api.post("/auth/reset-password", { token, password });
        return res.data?.data || res.data;
    },

    changePassword: async (currentPassword: string, password: string) => {
        // Matches backend: changePassword({ userId, currentPassword, password })
        const res = await api.post("/auth/change-password", {
            currentPassword,
            password,
        });
        return res.data?.data || res.data;
    },

    getMe: async () => {
        const res = await api.get("/auth/me");
        return res.data?.data || res.data;
    },
};