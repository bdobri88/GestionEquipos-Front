import React from 'react';
import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, actions }) => {
  return (
    <div className="pba-page-header">
      <div className="pba-header-text">
        <h1 className="pba-header-title">{title}</h1>
        {subtitle && <p className="pba-header-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="pba-header-actions">{actions}</div>}
    </div>
  );
};
