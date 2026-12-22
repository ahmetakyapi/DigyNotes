"use client";
import React, { Component, type ReactNode } from "react";
import { Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { WarningCircleIcon } from "@phosphor-icons/react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="mx-auto max-w-2xl px-4 py-10">
          <EmptyState
            icon={<WarningCircleIcon size={24} weight="duotone" color="var(--danger)" />}
            title={
              <>
                Bir Şeyler <Em>Ters Gitti</Em>
              </>
            }
            description="Sayfayı yenile ya da biraz sonra tekrar dene."
            primary={{ label: "Tekrar Dene", onClick: this.handleReset }}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
