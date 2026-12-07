import { motion } from 'framer-motion';
import { Phone, Mail, Award, Users } from 'lucide-react';
import InteractiveTiltCard from '../ui/InteractiveTiltCard';
import { useConfigStore } from '../../store';

export default function TeamSection() {
  const { config } = useConfigStore();

  const teamMembers = [
    {
      name: config.facultyConvenor.name,
      role: 'Faculty Convenor',
      affiliation: 'Department of Computational Biology',
      institution: 'SIMATS Engineering',
      phone: config.facultyConvenor.phone,
      tag: 'Academic & Evaluation Lead',
    },
    {
      name: config.studentConvenor.name,
      role: 'Student Convenor',
      affiliation: 'Student Organizing Council',
      institution: 'SIMATS Engineering',
      phone: config.studentConvenor.phone,
      tag: 'Delegation & Operations Lead',
    },
    {
      name: 'Department Faculty Council',
      role: 'Academic Advisory Board',
      affiliation: 'Computational Biology & Bioinformatics',
      institution: 'SIMATS Engineering',
      phone: config.facultyConvenor.phone,
      tag: 'Curriculum & Jury Panel',
    },
    {
      name: 'Student Technical Volunteers',
      role: 'Symposium Operations',
      affiliation: 'Hospitality, Event Desks & Logistics',
      institution: 'SIMATS Engineering',
      phone: config.studentConvenor.phone,
      tag: 'Check-In & Protocol Desk',
    },
  ];

  return (
    <section id="team" className="py-20 sm:py-24 border-t border-[var(--color-card-border)]">
      <div className="page-container">
        <div className="mb-12 pb-6 border-b border-[var(--color-card-border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-lime)]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
              Leadership & Coordination
            </span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-6xl text-[var(--color-text-title)] tracking-tight">
            Organizing Committee
          </h2>
        </div>

        <p className="text-sm text-[var(--color-text-muted)] max-w-md font-light leading-relaxed">
          Faculty leadership, student convenors, and organizing chairs steering GENOVATE 2027.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {teamMembers.map((member, idx) => (
          <InteractiveTiltCard
            key={idx}
            className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-card-border)] flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--color-accent-lime)] block mb-1">
                {member.role}
              </span>
              <h3 className="font-editorial text-2xl text-[var(--color-text-title)] mb-2">
                {member.name}
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] font-light leading-relaxed">
                {member.affiliation}
              </p>
              <p className="text-[11px] text-[var(--color-text-dim)] font-mono mt-1">
                {member.institution}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--color-card-border)] flex items-center justify-between text-xs font-mono">
              <span className="text-[11px] text-[var(--color-text-dim)]">{member.tag}</span>
              {member.phone && (
                <a
                  href={`tel:${member.phone}`}
                  className="text-[var(--color-accent-lime)] hover:underline flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>Call</span>
                </a>
              )}
            </div>
          </InteractiveTiltCard>
        ))}
      </div>
      </div>
    </section>
  );
}
