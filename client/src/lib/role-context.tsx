import { createContext, useContext, useState, ReactNode } from "react";

type Role = "supervisor" | "staff";

interface RoleContextType {
  role: Role;
  setRole: (role: Role) => void;
  isSupervisor: boolean;
  isStaff: boolean;
}

const RoleContext = createContext<RoleContextType>({
  role: "supervisor",
  setRole: () => {},
  isSupervisor: true,
  isStaff: false,
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("supervisor");
  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        isSupervisor: role === "supervisor",
        isStaff: role === "staff",
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  return useContext(RoleContext);
}
