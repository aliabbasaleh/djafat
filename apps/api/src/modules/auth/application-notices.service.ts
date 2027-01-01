import { Inject, Injectable, Logger } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { ACCOUNT_NOTICE_PORT, type AccountNoticePort, type Applicant } from './account-notice.port';

/**
 * FEAT-052 (SPEC-052-03 R1): « Votre dossier est bien arrivé », once an application is sent — its
 * status, when it was sent and what comes next, for the applicant to keep. Used by `couriers` and
 * `catalog`, which own the applications.
 */
@Injectable()
export class ApplicationNoticesService {
  private readonly logger = new Logger(ApplicationNoticesService.name);

  constructor(
    @Inject(ACCOUNT_NOTICE_PORT) private readonly notices: AccountNoticePort,
    private readonly users: UsersService,
  ) {}

  /**
   * Best effort and never awaited, like the welcome (SPEC-022-02 R8): the application is saved, a
   * mail server that is slow or down neither delays the answer nor undoes it. The address stays out
   * of the logs.
   */
  received(userId: string, applicant: Applicant, at: Date): void {
    const send = async () => {
      const to = (await this.users.getById(userId))?.email;
      const outcome = to
        ? await this.notices.send({ kind: 'application_received', to, applicant, at })
        : 'no address';
      if (outcome !== 'sent') {
        this.logger.warn(`Application received (${applicant.type}) saved; e-mail: ${outcome}`);
      }
    };
    void send().catch((err: unknown) => {
      this.logger.warn(
        `Application received (${applicant.type}) saved; e-mail not sent: ${err instanceof Error ? err.name : 'error'}`,
      );
    });
  }
}
