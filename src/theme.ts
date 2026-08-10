import type { ThemeConfig } from 'antd';

const theme: ThemeConfig = {
  token: {
    colorPrimary: '#ED6A0C',
    colorInfo: '#ED6A0C',
    colorSuccess: '#16A34A',
    colorWarning: '#F59E0B',
    colorError: '#E11D48',
    colorTextBase: '#1A1A1A',
    colorBgBase: '#FFFFFF',
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F5F5F5',
    borderRadius: 6,
    fontSize: 14,
    controlHeight: 36,
    lineHeight: 1.5715,
  },
  components: {
    Layout: {
      headerBg: '#FFFFFF',
      headerHeight: 56,
      siderBg: '#1A1A1A',
      triggerBg: '#262626',
    },
    Menu: {
      darkItemBg: '#1A1A1A',
      darkItemColor: '#BFBFBF',
      darkItemHoverBg: '#ED6A0C',
      darkItemSelectedBg: '#ED6A0C',
      darkSubMenuItemBg: '#141414',
      itemBorderRadius: 8,
    },
    Table: {
      headerBg: '#FAFAFA',
      headerColor: '#595959',
      rowHoverBg: '#FFF4EC',
      borderColor: '#F0F0F0',
      cellPaddingBlock: 10,
      cellPaddingInline: 12,
    },
    Button: {
      primaryShadow: '0 2px 0 rgba(237,106,12,0.1)',
    },
    Tabs: {
      inkBarColor: '#ED6A0C',
      itemActiveColor: '#ED6A0C',
      itemHoverColor: '#F07F2E',
    },
    Card: {
      borderRadiusLG: 8,
    },
    Input: {
      activeBorderColor: '#ED6A0C',
      hoverBorderColor: '#F07F2E',
    },
    Select: {
      optionSelectedBg: '#FFF4EC',
      optionSelectedColor: '#ED6A0C',
    },
    Pagination: {
      itemActiveBg: '#ED6A0C',
    },
    Steps: {
      dotSize: 8,
    },
    Badge: {
      colorPrimary: '#E11D48',
    },
    Tag: {
      borderRadiusSM: 4,
    },
  },
};

export default theme;
