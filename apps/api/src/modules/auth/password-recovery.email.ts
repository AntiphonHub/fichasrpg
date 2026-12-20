export interface RecoveryEmailSender {
  sendCode(email: string, code: string, requestId: string): Promise<void>;
}

export class RecoveryEmailDeliveryError extends Error {
  constructor(public readonly status: number) {
    super(`Resend respondeu HTTP ${status}`);
  }
}

export class ResendRecoveryEmailSender implements RecoveryEmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchEmail: (
      url: string,
      init?: RequestInit,
    ) => Promise<Response> = fetch,
  ) {}

  async sendCode(email: string, code: string, requestId: string) {
    const response = await this.fetchEmail("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `password-recovery/${requestId}`,
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: this.from,
        to: [email],
        subject: "Seu código de recuperação | Fichas RPG",
        text: `Seu código de recuperação é ${code}. Ele expira em 10 minutos e pode ser usado uma única vez. Se você não solicitou a recuperação, ignore esta mensagem.`,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;background:#f5f5f5;padding:32px 16px;color:#303030"><div style="max-width:480px;margin:auto;background:#fff;border-radius:20px;padding:32px"><p style="font-size:14px;font-weight:bold;margin:0 0 24px">Fichas RPG</p><h1 style="font-size:24px;margin:0 0 12px">Recuperar sua senha</h1><p style="font-size:16px;line-height:1.5">Use este código de 6 dígitos para continuar:</p><p style="background:#ededed;border-radius:16px;padding:18px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p><p style="font-size:14px;line-height:1.5">O código expira em 10 minutos. Se você não solicitou a recuperação, ignore este email.</p></div></div>`,
      }),
    });

    if (!response.ok) {
      // Não registre o conteúdo do email nem a resposta que possa conter dados pessoais.
      throw new RecoveryEmailDeliveryError(response.status);
    }
  }
}
