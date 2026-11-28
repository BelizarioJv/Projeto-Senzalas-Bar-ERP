import { api } from "./api";
import { LoginForm } from "@/types/login";
import { handleAxiosError } from "@/utils/handleAxiosError";

export async function login(data: LoginForm) {
  try {
    const response = await api.post("/login", data);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}
