import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from "react";

export interface AuthUser {
    id: number;
    username: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    role_id: number | null;
    role_name?: string | null;
    permissions?: string[];
    designation?: string | null;
    profile_photo?: string | null;
    is_active: number;
    created_at: string;
}

interface LoginResult {
    success: boolean;
    message?: string;
    user?: AuthUser;
}

interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    login: (
        username: string,
        password: string
    ) => Promise<LoginResult>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(
    undefined
);

export function AuthProvider({
    children
}: {
    children: ReactNode;
}) {

    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        const initializeAuth = async () => {

            try {

                const result =
                    await (window as any).api.auth.verifySession();

                if (result?.authenticated && result.user) {
                    setUser(result.user);
                } else {
                    setUser(null);
                }

            } catch (error) {

                console.error(
                    "AUTH INITIALIZATION ERROR",
                    error
                );

                setUser(null);

            } finally {

                setLoading(false);

            }
        };

        initializeAuth();

    }, []);

    const login = async (
        username: string,
        password: string
    ): Promise<LoginResult> => {

        const result =
            await (window as any).api.auth.login({
                username,
                password
            });

        if (result?.success && result.user) {
            window.sessionStorage.removeItem(
                "spectra-nova-welcome:" + result.user.id
            );

            setUser(result.user);
        }

        return result;

    };

    const logout = async (): Promise<void> => {

        await (window as any).api.auth.logout();

        setUser(null);

    };

    const refreshUser = async (): Promise<void> => {

        const current =
            await (window as any).api.auth.getCurrentUser();

        setUser(current ?? null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout,
                refreshUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );

}

export function useAuth(): AuthContextValue {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;

}
