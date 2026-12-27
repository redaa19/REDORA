export interface ContactConfig {
  readonly phone: {
    readonly display: string;
    readonly telHref: string;
  };
  readonly instagram: {
    readonly handle: string;
    readonly url: string;
  };
  readonly facebook: {
    readonly label: string;
    readonly url: string;
  };
}

export const REDORA_CONTACT: ContactConfig = {
  phone: {
    display: '01064315604',
    telHref: 'tel:01064315604',
  },
  instagram: {
    handle: '@reda_74h',
    url: 'https://www.instagram.com/reda_74h?fqnt=bXdteWhzbjI4am5i',
  },
  facebook: {
    label: 'Facebook',
    url: 'https://www.facebook.com/share/1CpLE5HFZR/',
  },
};

