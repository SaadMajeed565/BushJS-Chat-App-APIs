/** Pass to `gate.*` as the `model` argument so policy lookup uses `ChatGateSubject`. */
export class ChatGateSubject {
  constructor(
    public readonly chat: Record<string, unknown>,
    public readonly membership: Record<string, unknown> | null
  ) {}
}

function sameId(a: unknown, b: unknown): boolean {
  if (a == null || b == null) {
    return false;
  }
  return String(a) === String(b);
}

export class ChatPolicy {
  viewChat(user: any, subject: ChatGateSubject): boolean {
    if (!user?.id) {
      return false;
    }
    if (subject.membership) {
      return true;
    }
    return sameId(subject.chat.created_by, user.id);
  }

  sendMessage(user: any, subject: ChatGateSubject): boolean {
    return this.viewChat(user, subject);
  }

  inviteMember(user: any, subject: ChatGateSubject): boolean {
    if (!user?.id) {
      return false;
    }
    const isCreator = sameId(subject.chat.created_by, user.id);
    const isAdmin = subject.membership && String((subject.membership as any).role) === 'admin';
    return isCreator || !!isAdmin;
  }
}
