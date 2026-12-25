// Mock Authentication for Demo (Remove when backend is ready)

export const MOCK_USERS = {
  "admin@aspcs.patna.ac.in": {
    id: "1",
    name: "Super Admin",
    email: "admin@aspcs.patna.ac.in",
    role: "SUPER_ADMIN",
    password: "ASPCS@2024#Admin",
  },
  "office@aspcs.patna.ac.in": {
    id: "2",
    name: "Office Admin",
    email: "office@aspcs.patna.ac.in",
    role: "ADMIN",
    password: "Office@ASPCS2024",
  },
  "editor@aspcs.patna.ac.in": {
    id: "3",
    name: "Content Editor",
    email: "editor@aspcs.patna.ac.in",
    role: "EDITOR",
    password: "Editor@ASPCS2024",
  },
};

export function mockLogin(email: string, password: string) {
  // Simulate network delay
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const user = MOCK_USERS[email as keyof typeof MOCK_USERS];
      
      if (!user) {
        reject(new Error("Invalid email or password"));
        return;
      }

      if (user.password !== password) {
        reject(new Error("Invalid email or password"));
        return;
      }

      const { password: _, ...userWithoutPassword } = user;
      
      resolve({
        data: {
          user: userWithoutPassword,
          tokens: {
            accessToken: `mock-token-${Date.now()}`,
            refreshToken: `mock-refresh-${Date.now()}`,
            expiresIn: 900,
          },
        },
      });
    }, 500); // Simulate 500ms network delay
  });
}
